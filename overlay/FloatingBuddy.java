package com.wavelord.tech;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Outline;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class FloatingBuddy {
    public interface ServiceHost {
        void onExitOverlay();
    }

    private static final String PREFS = "wavelordtech_overlay_prefs";
    private static final String KEY_X = "bubble_x";
    private static final String KEY_Y = "bubble_y";
    private static final String GROQ_CHAT_URL = "https://wavelord-tech.netlify.app/.netlify/functions/groq-chat";

    private static final int BUBBLE_BG_COLOR = Color.parseColor("#000000");
    private static final int BUBBLE_RING_CYAN = Color.parseColor("#00E5FF");
    private static final int BUBBLE_RING_MAGENTA = Color.parseColor("#FF1493");
    private static final int BUBBLE_ACCENT_COLOR = Color.parseColor("#0077B6");
    private static final int MENU_BG_COLOR = Color.parseColor("#1C1C22");
    private static final int MENU_STROKE_COLOR = Color.parseColor("#33333C");
    private static final int INPUT_BG_COLOR = Color.parseColor("#2A2A33");
    private static final int HINT_TEXT_COLOR = Color.parseColor("#B5B5C2");
    private static final int DANGER_COLOR = Color.parseColor("#D92662");

    private static final int DRAG_THRESHOLD_PX = 12;
    private static final long JUST_DRAGGED_COOLDOWN_MS = 250L;
    private static final long LONG_PRESS_MS = 520L;

    private final Context ctx;
    private final ServiceHost host;
    private final WindowManager wm;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final SharedPreferences prefs;

    private ImageView bubbleView;
    private WindowManager.LayoutParams bubbleParams;
    private LinearLayout menuView;
    private LinearLayout confirmView;
    private LinearLayout chatView;
    private LinearLayout chatMessages;
    private ScrollView chatScroll;
    private SpeechRecognizer speechRecognizer;

    private final List<JSONObject> history = new ArrayList<>();

    private float downRawX;
    private float downRawY;
    private int startX;
    private int startY;
    private boolean moved;
    private boolean longPressTriggered;
    private long lastDragEndMs = 0L;
    private final Runnable longPressRunnable = () -> {
        if (!moved && bubbleView != null) {
            longPressTriggered = true;
            hideChat();
            hideConfirm();
            showMenu();
        }
    };

    public FloatingBuddy(Context ctx, ServiceHost host) {
        this.ctx = ctx.getApplicationContext();
        this.host = host;
        this.wm = (WindowManager) this.ctx.getSystemService(Context.WINDOW_SERVICE);
        this.prefs = this.ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private int dp(int value) {
        float density = ctx.getResources().getDisplayMetrics().density;
        return Math.round(value * density);
    }

    private DisplayMetrics getMetrics() {
        DisplayMetrics dm = new DisplayMetrics();
        if (wm != null && wm.getDefaultDisplay() != null) {
            wm.getDefaultDisplay().getRealMetrics(dm);
        } else {
            dm = ctx.getResources().getDisplayMetrics();
        }
        return dm;
    }

    private int overlayType() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
    }

    public void show() {
        if (bubbleView != null || wm == null) return;

        int size = dp(56);
        ImageView iv = new ImageView(ctx);
        int resId = ctx.getResources().getIdentifier("wavelord_w_logo", "drawable", ctx.getPackageName());
        if (resId != 0) {
            iv.setImageResource(resId);
        } else {
            iv.setImageResource(R.mipmap.ic_launcher);
        }
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setPadding(dp(4), dp(4), dp(4), dp(4));
        iv.setContentDescription("Wavelord Tech Wave Buddy");

        GradientDrawable bg = new GradientDrawable();
        bg.setShape(GradientDrawable.OVAL);
        bg.setColor(BUBBLE_BG_COLOR);
        bg.setStroke(dp(2), BUBBLE_RING_CYAN);
        iv.setBackground(bg);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            iv.setElevation(dp(8));
            iv.setOutlineProvider(new ViewOutlineProvider() {
                @Override
                public void getOutline(View view, Outline outline) {
                    outline.setOval(0, 0, view.getWidth(), view.getHeight());
                }
            });
            iv.setClipToOutline(true);
        }

        bubbleParams = new WindowManager.LayoutParams(
                size,
                size,
                overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
        );
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        bubbleParams.x = prefs.getInt(KEY_X, dp(16));
        bubbleParams.y = prefs.getInt(KEY_Y, dp(220));
        clampPosition();

        iv.setOnTouchListener((v, event) -> {
            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    downRawX = event.getRawX();
                    downRawY = event.getRawY();
                    startX = bubbleParams.x;
                    startY = bubbleParams.y;
                    moved = false;
                    longPressTriggered = false;
                    mainHandler.removeCallbacks(longPressRunnable);
                    mainHandler.postDelayed(longPressRunnable, LONG_PRESS_MS);
                    return true;
                case MotionEvent.ACTION_MOVE:
                    float dx = event.getRawX() - downRawX;
                    float dy = event.getRawY() - downRawY;
                    if (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX) {
                        moved = true;
                        mainHandler.removeCallbacks(longPressRunnable);
                        bubbleParams.x = startX + Math.round(dx);
                        bubbleParams.y = startY + Math.round(dy);
                        clampPosition();
                        if (bubbleView != null) {
                            wm.updateViewLayout(bubbleView, bubbleParams);
                        }
                    }
                    return true;
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    mainHandler.removeCallbacks(longPressRunnable);
                    long now = System.currentTimeMillis();
                    if (longPressTriggered) {
                        longPressTriggered = false;
                        return true;
                    }
                    if (!moved && now - lastDragEndMs >= JUST_DRAGGED_COOLDOWN_MS) {
                        toggleMenu();
                    } else if (moved) {
                        lastDragEndMs = now;
                        DisplayMetrics dm = getMetrics();
                        int maxX = Math.max(dp(8), dm.widthPixels - dp(56) - dp(8));
                        int centerX = bubbleParams.x + dp(28);
                        bubbleParams.x = centerX < dm.widthPixels / 2 ? dp(8) : maxX;
                        clampPosition();
                        savePosition();
                        if (bubbleView != null) {
                            wm.updateViewLayout(bubbleView, bubbleParams);
                        }
                    }
                    return true;
                default:
                    return false;
            }
        });

        bubbleView = iv;
        wm.addView(bubbleView, bubbleParams);
    }

    private void clampPosition() {
        if (bubbleParams == null) return;
        DisplayMetrics dm = getMetrics();
        int maxX = Math.max(dp(8), dm.widthPixels - dp(60) - dp(8));
        int maxY = Math.max(dp(24), dm.heightPixels - dp(60) - dp(24));
        bubbleParams.x = Math.max(dp(8), Math.min(bubbleParams.x, maxX));
        bubbleParams.y = Math.max(dp(24), Math.min(bubbleParams.y, maxY));
    }

    private void savePosition() {
        if (bubbleParams == null) return;
        prefs.edit()
                .putInt(KEY_X, bubbleParams.x)
                .putInt(KEY_Y, bubbleParams.y)
                .apply();
    }

    private void toggleMenu() {
        if (chatView != null) {
            hideChat();
            return;
        }
        if (menuView != null) {
            hideMenu();
        } else {
            showMenu();
        }
    }

    private void showMenu() {
        if (menuView != null || wm == null) return;
        DisplayMetrics dm = getMetrics();
        int width = Math.min(Math.max(dp(260), dm.widthPixels - dp(24)), dp(560));

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(28, 28, 28, 28);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(MENU_BG_COLOR);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(1), MENU_STROKE_COLOR);
        card.setBackground(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            card.setElevation(dp(14));
        }

        // Header
        LinearLayout header = new LinearLayout(ctx);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);

        TextView title = new TextView(ctx);
        title.setText("Wave Buddy");
        title.setTextColor(Color.WHITE);
        title.setTextSize(20);
        title.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
        );
        header.addView(title, titleLp);

        TextView closeBtn = new TextView(ctx);
        closeBtn.setText("\u2715");
        closeBtn.setTextColor(Color.WHITE);
        closeBtn.setTextSize(20);
        closeBtn.setPadding(dp(8), dp(4), dp(8), dp(4));
        closeBtn.setOnClickListener(v -> hideMenu());
        header.addView(closeBtn);
        card.addView(header);

        // EXACTLY 3 buttons in minimized state: Return to App / Talk to AI / Close App (Yes/No confirm)
        card.addView(makeMenuButton("Return to App", v -> returnToApp()));
        card.addView(makeMenuButton("Talk to AI", v -> {
            hideMenu();
            showChat();
        }));
        TextView closeAppBtn = makeMenuButton("Close App", v -> {
            hideMenu();
            showCloseConfirm();
        });
        closeAppBtn.setTextColor(BUBBLE_RING_MAGENTA);
        card.addView(closeAppBtn);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                width,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                PixelFormat.TRANSLUCENT
        );
        lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(84);

        card.setOnTouchListener((v, event) -> {
            if (event.getAction() == MotionEvent.ACTION_OUTSIDE) {
                hideMenu();
                return true;
            }
            return false;
        });

        menuView = card;
        wm.addView(menuView, lp);
    }

    private TextView makeMenuButton(String label, View.OnClickListener listener) {
        TextView btn = new TextView(ctx);
        btn.setText(label);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(18);
        btn.setTypeface(null, Typeface.BOLD);
        btn.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        btn.setBackgroundColor(Color.TRANSPARENT);
        btn.setPadding(dp(8), 28, dp(8), 28);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        lp.topMargin = dp(8);
        btn.setLayoutParams(lp);
        btn.setOnClickListener(listener);
        return btn;
    }

    private void showChat() {
        if (chatView != null || wm == null) return;
        DisplayMetrics dm = getMetrics();
        int width = Math.min(Math.max(dp(280), dm.widthPixels - dp(24)), dp(560));
        int maxScrollHeight = Math.max(dp(180), Math.round(dm.heightPixels * 0.48f));

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(24, 24, 24, 24);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(MENU_BG_COLOR);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(1), MENU_STROKE_COLOR);
        card.setBackground(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            card.setElevation(dp(14));
        }

        // Header: Back + Title + Close
        LinearLayout header = new LinearLayout(ctx);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);

        TextView backBtn = new TextView(ctx);
        backBtn.setText("\u2190");
        backBtn.setTextColor(Color.WHITE);
        backBtn.setTextSize(20);
        backBtn.setPadding(dp(4), dp(4), dp(12), dp(4));
        backBtn.setOnClickListener(v -> {
            hideChat();
            showMenu();
        });
        header.addView(backBtn);

        TextView title = new TextView(ctx);
        title.setText("Wave Buddy - Talk to AI");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setTypeface(null, Typeface.BOLD);
        title.setLayoutParams(new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
        ));
        header.addView(title);

        TextView closeBtn = new TextView(ctx);
        closeBtn.setText("\u2715");
        closeBtn.setTextColor(Color.WHITE);
        closeBtn.setTextSize(20);
        closeBtn.setPadding(dp(8), dp(4), dp(4), dp(4));
        closeBtn.setOnClickListener(v -> hideChat());
        header.addView(closeBtn);
        card.addView(header);

        // Messages ScrollView
        chatScroll = new ScrollView(ctx);
        chatMessages = new LinearLayout(ctx);
        chatMessages.setOrientation(LinearLayout.VERTICAL);
        chatMessages.setPadding(0, dp(10), 0, dp(10));
        chatScroll.addView(chatMessages, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        ));
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                maxScrollHeight
        );
        scrollLp.topMargin = dp(6);
        card.addView(chatScroll, scrollLp);

        if (history.isEmpty()) {
            addChatBubble(
                    "Yo! I'm Wave Buddy. Ask me anything right here while your app stays collapsed!",
                    false
            );
        } else {
            for (JSONObject entry : history) {
                String role = entry.optString("role", "assistant");
                String content = entry.optString("content", "");
                if (!TextUtils.isEmpty(content)) {
                    addChatBubble(content, "user".equals(role));
                }
            }
        }

        // Input Row
        LinearLayout inputRow = new LinearLayout(ctx);
        inputRow.setOrientation(LinearLayout.HORIZONTAL);
        inputRow.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams rowLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        rowLp.topMargin = dp(8);

        EditText input = new EditText(ctx);
        input.setHint("Ask Wave Buddy anything...");
        input.setHintTextColor(HINT_TEXT_COLOR);
        input.setTextColor(Color.WHITE);
        input.setTextSize(16);
        input.setSingleLine(true);
        input.setImeOptions(EditorInfo.IME_ACTION_SEND);
        input.setPadding(dp(12), dp(10), dp(12), dp(10));
        GradientDrawable inputBg = new GradientDrawable();
        inputBg.setColor(INPUT_BG_COLOR);
        inputBg.setCornerRadius(dp(12));
        input.setBackground(inputBg);
        inputRow.addView(input, new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
        ));

        Runnable doSend = () -> {
            String query = input.getText().toString().trim();
            if (!TextUtils.isEmpty(query)) {
                input.setText("");
                sendChatQuery(query);
            }
        };

        input.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEND) {
                doSend.run();
                return true;
            }
            return false;
        });

        TextView micBtn = new TextView(ctx);
        micBtn.setText("\uD83C\uDFA4");
        micBtn.setTextSize(18);
        micBtn.setGravity(Gravity.CENTER);
        micBtn.setPadding(dp(12), dp(10), dp(12), dp(10));
        GradientDrawable micBg = new GradientDrawable();
        micBg.setColor(INPUT_BG_COLOR);
        micBg.setCornerRadius(dp(12));
        micBtn.setBackground(micBg);
        LinearLayout.LayoutParams micLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        micLp.leftMargin = dp(6);
        micBtn.setOnClickListener(v -> startOverlayVoice());
        inputRow.addView(micBtn, micLp);

        TextView sendBtn = new TextView(ctx);
        sendBtn.setText("Send");
        sendBtn.setTextColor(Color.WHITE);
        sendBtn.setTextSize(16);
        sendBtn.setTypeface(null, Typeface.BOLD);
        sendBtn.setGravity(Gravity.CENTER);
        sendBtn.setPadding(dp(16), dp(10), dp(16), dp(10));
        GradientDrawable sendBg = new GradientDrawable();
        sendBg.setColor(BUBBLE_ACCENT_COLOR);
        sendBg.setCornerRadius(dp(12));
        sendBtn.setBackground(sendBg);
        LinearLayout.LayoutParams sendLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        sendLp.leftMargin = dp(6);
        sendBtn.setOnClickListener(v -> doSend.run());
        inputRow.addView(sendBtn, sendLp);

        card.addView(inputRow, rowLp);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                width,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                PixelFormat.TRANSLUCENT
        );
        lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(84);
        lp.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                | WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE;

        card.setOnTouchListener((v, event) -> {
            if (event.getAction() == MotionEvent.ACTION_OUTSIDE) {
                hideChat();
                return true;
            }
            return false;
        });

        chatView = card;
        wm.addView(chatView, lp);
        input.requestFocus();
    }

    private TextView addChatBubble(String text, boolean isMe) {
        TextView tv = new TextView(ctx);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(16);
        tv.setPadding(dp(12), dp(10), dp(12), dp(10));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(isMe ? BUBBLE_ACCENT_COLOR : INPUT_BG_COLOR);
        bg.setCornerRadius(dp(14));
        tv.setBackground(bg);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        lp.gravity = isMe ? Gravity.END : Gravity.START;
        lp.topMargin = dp(6);
        if (chatMessages != null) {
            chatMessages.addView(tv, lp);
        }
        scrollToBottom();
        return tv;
    }

    private void scrollToBottom() {
        if (chatScroll != null) {
            chatScroll.post(() -> {
                if (chatScroll != null) {
                    chatScroll.fullScroll(View.FOCUS_DOWN);
                }
            });
        }
    }

    private void trimHistory() {
        while (history.size() > 12) {
            history.remove(0);
        }
    }

    private void sendChatQuery(String query) {
        addChatBubble(query, true);
        try {
            JSONObject userMsg = new JSONObject();
            userMsg.put("role", "user");
            userMsg.put("content", query);
            history.add(userMsg);
            trimHistory();
        } catch (Exception ignored) {
        }

        final TextView thinkingView = addChatBubble("Thinking...", false);

        new Thread(() -> {
            HttpURLConnection conn = null;
            String replyText;
            try {
                URL url = new URL(GROQ_CHAT_URL);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setDoOutput(true);

                JSONObject payload = new JSONObject();
                payload.put("message", query);
                payload.put("query", query);
                payload.put("mode", "general");
                JSONArray msgsArr = new JSONArray();
                for (JSONObject m : history) {
                    msgsArr.put(m);
                }
                payload.put("messages", msgsArr);

                try (OutputStream os = conn.getOutputStream()) {
                    os.write(payload.toString().getBytes(StandardCharsets.UTF_8));
                }

                int code = conn.getResponseCode();
                InputStream stream = code >= 200 && code < 300
                        ? conn.getInputStream()
                        : conn.getErrorStream();
                StringBuilder sb = new StringBuilder();
                if (stream != null) {
                    try (BufferedReader br = new BufferedReader(
                            new InputStreamReader(stream, StandardCharsets.UTF_8)
                    )) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            sb.append(line);
                        }
                    }
                }

                if (code >= 200 && code < 300) {
                    JSONObject json = new JSONObject(sb.toString());
                    String parsed = json.optString("reply", "");
                    if (TextUtils.isEmpty(parsed)) parsed = json.optString("answer", "");
                    if (TextUtils.isEmpty(parsed)) parsed = json.optString("text", "");
                    replyText = TextUtils.isEmpty(parsed)
                            ? "No reply right now - try again!"
                            : parsed;
                } else {
                    String err = sb.toString();
                    try {
                        JSONObject errJson = new JSONObject(sb.toString());
                        String msg = errJson.optString("error", "");
                        if (!TextUtils.isEmpty(msg)) err = msg;
                    } catch (Exception ignored) {
                    }
                    replyText = "AI error: " + err;
                }
            } catch (Exception e) {
                replyText = "Could not reach AI right now - check internet and try again.";
            } finally {
                if (conn != null) conn.disconnect();
            }

            final String finalReply = replyText;
            mainHandler.post(() -> {
                thinkingView.setText(finalReply);
                try {
                    JSONObject botMsg = new JSONObject();
                    botMsg.put("role", "assistant");
                    botMsg.put("content", finalReply);
                    history.add(botMsg);
                    trimHistory();
                } catch (Exception ignored) {
                }
                scrollToBottom();
            });
        }).start();
    }

    private void startOverlayVoice() {
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(
                    ctx,
                    "Voice permission off - type instead or open App to allow mic",
                    Toast.LENGTH_LONG
            ).show();
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(ctx)) {
            Toast.makeText(ctx, "Voice not supported - type instead", Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            stopVoice();
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(ctx);
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    Toast.makeText(ctx, "Listening...", Toast.LENGTH_SHORT).show();
                }

                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}

                @Override
                public void onError(int error) {
                    Toast.makeText(ctx, "Voice not supported - type instead", Toast.LENGTH_SHORT).show();
                }

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (matches != null && !matches.isEmpty()) {
                        sendChatQuery(matches.get(0));
                    }
                }

                @Override public void onPartialResults(Bundle partialResults) {}
                @Override public void onEvent(int eventType, Bundle params) {}
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            speechRecognizer.startListening(intent);
        } catch (Exception e) {
            Toast.makeText(ctx, "Voice not supported - type instead", Toast.LENGTH_SHORT).show();
        }
    }

    private void stopVoice() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.stopListening();
                speechRecognizer.cancel();
                speechRecognizer.destroy();
            } catch (Exception ignored) {
            }
            speechRecognizer = null;
        }
    }

    private void showCloseConfirm() {
        if (confirmView != null || wm == null) return;
        DisplayMetrics dm = getMetrics();
        int width = Math.min(Math.max(dp(260), dm.widthPixels - dp(32)), dp(380));

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(18), dp(18), dp(18));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(MENU_BG_COLOR);
        bg.setCornerRadius(dp(18));
        bg.setStroke(dp(1), MENU_STROKE_COLOR);
        card.setBackground(bg);

        TextView heading = new TextView(ctx);
        heading.setText("Close Wavelord-Tech?");
        heading.setTextColor(Color.WHITE);
        heading.setTextSize(18);
        heading.setTypeface(null, Typeface.BOLD);
        card.addView(heading);

        TextView desc = new TextView(ctx);
        desc.setText("Tap Yes to close the app or No to keep Wave Buddy floating.");
        desc.setTextColor(HINT_TEXT_COLOR);
        desc.setTextSize(13);
        LinearLayout.LayoutParams dLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        dLp.topMargin = dp(6);
        card.addView(desc, dLp);

        LinearLayout row = new LinearLayout(ctx);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.END);
        LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        rLp.topMargin = dp(14);

        TextView noBtn = new TextView(ctx);
        noBtn.setText("No");
        noBtn.setTextColor(Color.WHITE);
        noBtn.setTextSize(15);
        noBtn.setTypeface(null, Typeface.BOLD);
        noBtn.setPadding(dp(18), dp(10), dp(18), dp(10));
        GradientDrawable noBg = new GradientDrawable();
        noBg.setColor(INPUT_BG_COLOR);
        noBg.setCornerRadius(dp(12));
        noBtn.setBackground(noBg);
        noBtn.setOnClickListener(v -> hideConfirm());
        row.addView(noBtn);

        TextView yesBtn = new TextView(ctx);
        yesBtn.setText("Yes");
        yesBtn.setTextColor(Color.WHITE);
        yesBtn.setTextSize(15);
        yesBtn.setTypeface(null, Typeface.BOLD);
        yesBtn.setPadding(dp(18), dp(10), dp(18), dp(10));
        GradientDrawable yesBg = new GradientDrawable();
        yesBg.setColor(DANGER_COLOR);
        yesBg.setCornerRadius(dp(12));
        yesBtn.setBackground(yesBg);
        LinearLayout.LayoutParams yLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        yLp.leftMargin = dp(10);
        yesBtn.setOnClickListener(v -> exitApp());
        row.addView(yesBtn, yLp);

        card.addView(row, rLp);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                width,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                PixelFormat.TRANSLUCENT
        );
        lp.gravity = Gravity.CENTER;

        card.setOnTouchListener((v, event) -> {
            if (event.getAction() == MotionEvent.ACTION_OUTSIDE) {
                hideConfirm();
                return true;
            }
            return false;
        });

        confirmView = card;
        wm.addView(confirmView, lp);
    }

    private void hideConfirm() {
        if (confirmView != null && wm != null) {
            try {
                wm.removeView(confirmView);
            } catch (Exception ignored) {
            }
            confirmView = null;
        }
    }

    private void returnToApp() {
        hide();
        host.onExitOverlay();
        Intent i = new Intent(ctx, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_SINGLE_TOP
                | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        ctx.startActivity(i);
    }

    private void exitApp() {
        hide();
        host.onExitOverlay();
        MainActivity.finishIfRunning();
        Process.killProcess(Process.myPid());
    }

    private void hideMenu() {
        if (menuView != null && wm != null) {
            try {
                wm.removeView(menuView);
            } catch (Exception ignored) {
            }
            menuView = null;
        }
    }

    private void hideChat() {
        stopVoice();
        if (chatView != null && wm != null) {
            try {
                wm.removeView(chatView);
            } catch (Exception ignored) {
            }
            chatView = null;
            chatMessages = null;
            chatScroll = null;
        }
    }

    public void hide() {
        mainHandler.removeCallbacks(longPressRunnable);
        hideMenu();
        hideConfirm();
        hideChat();
        if (bubbleView != null && wm != null) {
            try {
                wm.removeView(bubbleView);
            } catch (Exception ignored) {
            }
            bubbleView = null;
        }
    }
}
