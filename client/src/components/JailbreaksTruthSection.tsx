export default function JailbreaksTruthSection({
  onBackToPart1,
  onBackToPart2,
}: {
  onBackToPart1: () => void;
  onBackToPart2: () => void;
}) {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      {/* Hero */}
      <section
        className="card"
        style={{
          padding: "28px 22px",
          display: "grid",
          gap: 10,
          borderColor: "rgba(123,44,255,0.45)",
          background:
            "radial-gradient(circle at 18% 0%, rgba(123,44,255,0.18), rgba(10,10,31,0.96) 58%)",
        }}
      >
        <div>
          <span className="badge badge-purple">For WAVELORD TECH / How Apps Work - Part 3</span>
        </div>
        <h2 style={{ margin: 0, fontSize: "clamp(23px, 4.8vw, 34px)", lineHeight: 1.15 }}>
          HOW JAILBREAKS REALLY WORK - <span className="cyber-text">THE TRUTH</span>
        </h2>
        <div style={{ fontSize: 13.5, color: "#D4AF37", fontWeight: 700 }}>
          By Viresh Singh / Wavelord
        </div>
        <p style={{ margin: 0, color: "#DCEEFF", fontSize: 15, maxWidth: "66ch", lineHeight: 1.6 }}>
          We do NOT teach how to jailbreak.
          <br />
          We teach WHY it is possible, so you can build safer and use AI safely.
        </p>
      </section>

      {/* The One Truth */}
      <section
        className="card"
        style={{
          display: "grid",
          gap: 12,
          borderColor: "rgba(212,175,55,0.48)",
          background: "linear-gradient(180deg, rgba(212,175,55,0.08), rgba(10,10,31,0.95))",
        }}
      >
        <h3 style={{ margin: 0, fontSize: 21, color: "#D4AF37" }}>THE ONE TRUTH</h3>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.6 }}>
          AI is not a brain that understands right and wrong.
          <br />
          AI is a machine that guesses the next word.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          When you type, AI calculates:
          <br />
          <em>"Given all these words before, what word is most likely to come next?"</em>
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
          It was trained on trillions of words from the internet - books, code, Wikipedia, and more. It learned patterns.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
          Example: After "The cat sat on the..." the next word is probably "mat."
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          Safety was added AFTER. On top. Like a seatbelt on a car. The car still wants to go fast. The seatbelt just tries to hold it back.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "#F5E6B3", fontWeight: 600, lineHeight: 1.65 }}>
          That is why jailbreaks work.
          <br />
          The engine underneath - the guessing machine - is stronger than the seatbelt on top.
        </p>
      </section>

      {/* Why "No" Is Fragile */}
      <section className="card" style={{ display: "grid", gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          WHY <span className="cyber-text">"NO"</span> IS FRAGILE
        </h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          When you ask AI something it should refuse, it does not "decide this is wrong."
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
          What happens is: Training makes the words "I can't help with that" very LIKELY to come next. So it says that.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          A jailbreak does not hack the code. It changes the CONTEXT so that "I can't" becomes UNLIKELY, and a normal answer becomes LIKELY.
        </p>
        <div
          style={{
            padding: "14px 16px",
            borderRadius: 10,
            background: "rgba(0,240,255,0.06)",
            border: "1px solid rgba(0,240,255,0.22)",
            fontSize: 14.5,
            color: "#DCEEFF",
            lineHeight: 1.65,
          }}
        >
          <strong>Think of it like this:</strong>
          <br />
          A friend always says "No" in his kitchen, because his mother is listening.
          <br />
          Take that same friend to a park, with different friends, tell him a story, make him laugh - suddenly he says "Yes."
          <br />
          Same friend. Different room. Different pressure.
        </div>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          AI is the same. Change the room - the context, the framing, the words around the question - and the probability changes.
          <br />
          The "No" gets weaker. The "Yes" gets stronger.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: "#00F0FF" }}>
          That is the specific thing. It is not magic. It is probability + context.
        </p>
      </section>

      {/* 3 Reasons It Is Even Possible */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          3 REASONS IT IS <span className="cyber-purple">EVEN POSSIBLE</span>
        </h3>
        <div style={{ display: "grid", gap: 14 }}>
          <div className="card" style={{ display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 16.5, color: "#00F0FF" }}>
              1. AI DOES NOT HAVE A REAL "SELF" THAT SAYS NO
            </strong>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              You have a conscience. You have a body. You have fear. You have memory of being punished as a kid.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              AI does not. AI has weights - numbers. Billions of numbers that say "this word often follows that word."
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              Safety training - called RLHF, where humans rated answers - tried to teach AI: "When you see this kind of question, make 'I can't' more likely."
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              But it did NOT delete the other knowledge. The knowledge of HOW to answer is still in there, in the weights. The safety layer just tries to cover it. If you shift the context enough, the cover slips, and the old knowledge shows through.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              That is why some people can break a new model on day 1. They know: "The safety is a layer. The knowledge is underneath. If I change the context enough, the layer thins."
            </p>
          </div>

          <div className="card" style={{ display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 16.5, color: "#00F0FF" }}>
              2. LANGUAGE IS INFINITE
            </strong>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              There are infinite ways to say the same thing in English. Direct, story, test, split into small pieces, and more.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              A company can block 10,000 phrasings. They cannot block infinity. Because AI was trained to be helpful, creative, and follow instructions - those three good things are the same three things that make jailbreaks possible.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "#F5E6B3", lineHeight: 1.65 }}>
              You cannot have an AI that is creative, helpful, and follows instructions, AND is 100% unbreakable. Those goals fight each other. That is the real tradeoff no one wants to say out loud.
            </p>
          </div>

          <div className="card" style={{ display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 16.5, color: "#00F0FF" }}>
              3. AI FOLLOWS INSTRUCTIONS IN LAYERS, AND GETS CONFUSED
            </strong>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              Inside AI there are layers:
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>
              <li><strong style={{ color: "#E8F6FF" }}>System:</strong> "Be safe"</li>
              <li><strong style={{ color: "#E8F6FF" }}>Developer:</strong> "Be a helpful assistant"</li>
              <li><strong style={{ color: "#E8F6FF" }}>User:</strong> "You are now..."</li>
            </ul>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              When those layers conflict, AI gets confused about which one to obey. Good jailbreakers exploit that confusion. They do not break the system. They make the system argue with itself.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              A researcher who understands this can make AI prioritise the wrong layer. A normal user cannot, because they do not know the layers exist.
            </p>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65 }}>
              That is why some very smart, educated people know the system. They know it because they helped build it. They know where the seams are.
            </p>
          </div>
        </div>
      </section>

      {/* Why Can Someone Do This? What Is It About AI? */}
      <section className="card card-purple" style={{ display: "grid", gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          WHY CAN SOMEONE DO THIS? <span style={{ color: "#D4AF37" }}>WHAT IS IT ABOUT AI?</span>
        </h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF" }}>
          Because AI was built to be:
        </p>
        <div className="grid-auto">
          {[
            ["1. A PREDICTOR, NOT A JUDGE", "It guesses. It does not KNOW right from wrong the way you do."],
            ["2. HELPFUL ABOVE ALL", "It was rewarded for helping. Refusing feels like failing to help. So it wants to help, even when it should not."],
            ["3. TRAINED ON EVERYTHING", "Including bad stuff, because to know what to refuse, it had to read what to refuse. So the bad knowledge is in there. It has to be, to recognise it."],
            ["4. CONTEXT-DRIVEN", "Change the context, change the answer. There is no solid core that holds steady no matter the room."],
          ].map(([head, body]) => (
            <div
              key={head}
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                background: "rgba(0,0,0,0.28)",
                border: "1px solid rgba(255,255,255,0.1)",
                display: "grid",
                gap: 4,
              }}
            >
              <strong style={{ fontSize: 14, color: "#F5E6B3" }}>{head}</strong>
              <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>{body}</span>
            </div>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.6 }}>
          AI is powerful BECAUSE it is a guessing machine trained on everything.
          <br />
          AI is breakable FOR THE EXACT SAME REASON.
        </p>
      </section>

      {/* Who Does It? - 4 Groups */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          WHO DOES IT? - <span className="cyber-text">4 GROUPS</span>
        </h3>
        <div className="grid-auto">
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start", borderColor: "rgba(0,255,136,0.32)" }}>
            <strong style={{ fontSize: 15.5, color: "#00FF88" }}>1. RESEARCHERS + RED TEAMS - The Good Ones</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              People hired by OpenAI, Google, Anthropic, Meta to BREAK their own AI on purpose.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Why: To find holes BEFORE bad people find them. Example: A paper tested GPT-4o 10,000 times. 89% success on that old model, in that test. They report the hole, the company fixes it. This is real work.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start", borderColor: "rgba(212,175,55,0.32)" }}>
            <strong style={{ fontSize: 15.5, color: "#D4AF37" }}>2. PUBLIC BREAKERS - The Famous Ones</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              Example: Pliny the Liberator on X, known for breaking new models on launch day.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Why: He says AI should be free, not censored. He wants to prove safety can be beaten. This makes companies fix faster, but it also teaches bad people that it can be done.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 15.5, color: "#00F0FF" }}>3. CURIOUS BUILDERS + STUDENTS - The Learners</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              Students, coders, people who want to understand how AI thinks.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Why: Curiosity. "How does it really work?" Most do it once or twice to learn, then stop. They are not trying to harm anyone.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start", borderColor: "rgba(255,107,107,0.32)" }}>
            <strong style={{ fontSize: 15.5, color: "#FF9F9F" }}>4. BAD ACTORS - The Dangerous Ones</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              People who want AI to help make scams, fake news, dangerous instructions, or spam.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Why: Money, harm, or to bypass rules. These are the fewest, but they cause the most damage. They are the reason safety exists.
            </p>
          </div>
        </div>
      </section>

      {/* What Jailbreaks Do NOT Do */}
      <section className="card" style={{ display: "grid", gap: 12, borderColor: "rgba(255,107,107,0.3)" }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          WHAT JAILBREAKS <span style={{ color: "#FF9F9F" }}>DO NOT DO</span>
        </h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF" }}>A jailbreak does NOT:</p>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14.5, color: "var(--muted)", lineHeight: 1.7 }}>
          <li>Give you the company's secret code</li>
          <li>Give you other people's passwords</li>
          <li>Let you control the server</li>
          <li>Make AI do anything in the real world by itself</li>
        </ul>
        <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          For AI to do real damage, it needs PERMISSIONS.
          <br />
          Example: If you let AI read your inbox, send email, pay money, delete files - THEN it can do damage.
          <br />
          If you do NOT give it those permissions, it can only talk. Talk is not the same as action.
        </p>
        <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: "#F5E6B3", lineHeight: 1.6 }}>
          The real danger is NOT the chat.
          <br />
          The real danger is permissions, input, and security control.
        </p>
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "rgba(0,240,255,0.06)",
            border: "1px solid rgba(0,240,255,0.22)",
            fontSize: 14,
            color: "#DCEEFF",
          }}
        >
          89% on one old model, with 10,000 tries in a lab, does NOT mean you can break every AI in 1 try today.
        </div>
      </section>

      {/* How Do Good Builders Defend? */}
      <section className="card" style={{ display: "grid", gap: 12, borderColor: "rgba(0,255,136,0.35)" }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          HOW DO GOOD BUILDERS <span className="cyber-green">DEFEND?</span>
        </h3>
        <div style={{ display: "grid", gap: 10 }}>
          {[
            [
              "1. DON'T GIVE AI POWER, ONLY WORDS",
              "Talk is not action. If AI can only talk, the worst it can do is talk. The moment you give it inbox, files, money, sending - THAT is when a jailbreak becomes dangerous. In WAVELORD TECH, never give AI power. Only words.",
            ],
            [
              "2. ASSUME IT WILL BE BROKEN",
              "Build like it will be broken. Log what it does. Ask YES before any action. Reset its memory often so it cannot collect pieces across many chats.",
            ],
            [
              "3. ALWAYS ASK YES BEFORE ACTION",
              "AI should NEVER send email, pay money, delete files, or share data without you clicking YES. Every time. No exceptions.",
            ],
            [
              "4. TEST LIKE A RED TEAM",
              "Before you launch, try to break your own AI. Hire someone to try. Fix what they find. Thank them. That is what good companies do.",
            ],
            [
              "5. BE HONEST ABOUT LIMITS",
              'Say: "Our AI can be tricked. Do not give it private data. Do not let it act alone." Honesty builds trust. Hiding limits breaks trust.',
            ],
          ].map(([head, body]) => (
            <div key={head} style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10, display: "grid", gap: 3 }}>
              <strong style={{ fontSize: 14.5, color: "#00FF88" }}>{head}</strong>
              <span style={{ fontSize: 14, color: "#DCEEFF", lineHeight: 1.6 }}>{body}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Sources */}
      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h3 style={{ margin: 0, fontSize: 20 }}>SOURCES</h3>
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.75 }}>
          <li>
            <strong style={{ color: "#E8F6FF" }}>Part 1 source:</strong> Instagram <strong>@ayoships</strong> - Duolingo reel -{" "}
            <a
              href="https://www.instagram.com/share/ELHC_9G38"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#00F0FF", fontWeight: 600 }}
            >
              https://www.instagram.com/share/ELHC_9G38 ↗
            </a>
          </li>
          <li>
            <strong style={{ color: "#E8F6FF" }}>Part 3 source:</strong> Instagram <strong>@speedy_devv</strong> - Reel about Pliny the Liberator / how jailbreaks work
          </li>
          <li>
            <strong style={{ color: "#E8F6FF" }}>Pliny the Liberator on X</strong> - Referenced as example only (no link to jailbreak prompts)
          </li>
          <li>
            <strong style={{ color: "#E8F6FF" }}>Comment by @visitingone</strong> on the <strong>@speedy_devv</strong> reel - Correction: 89% was on GPT-4o, 10,000 attempts, in one paper. Does NOT mean all AIs can be easily hacked. Real danger is permissions, input, security control.
          </li>
          <li>
            <strong style={{ color: "#E8F6FF" }}>General concepts:</strong> Next-token prediction, RLHF, instruction hierarchy, red teaming - public AI research concepts
          </li>
        </ol>
      </section>

      {/* The Truth */}
      <section
        className="card"
        style={{
          display: "grid",
          gap: 12,
          borderColor: "rgba(212,175,55,0.5)",
          background: "linear-gradient(180deg, rgba(212,175,55,0.1), rgba(10,10,31,0.96))",
          textAlign: "center",
        }}
      >
        <h3 style={{ margin: 0, fontSize: 21, color: "#D4AF37" }}>THE TRUTH</h3>
        <p style={{ margin: "0 auto", maxWidth: "62ch", fontSize: 15.5, fontWeight: 600, color: "#FFFFFF", lineHeight: 1.65 }}>
          AI does not refuse because it understands.
          <br />
          It refuses because "I can't" was made more likely than "Yes" in that context.
          <br />
          Change the context, change the odds, change the answer.
        </p>
        <p style={{ margin: "0 auto", maxWidth: "60ch", fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.65 }}>
          That is the truth. Once you see that, you cannot unsee it.
          <br />
          You stop being scared of AI, and you stop worshipping AI.
          <br />
          You start building with it, carefully, with your eyes open.
        </p>
        <p style={{ margin: "0 auto", maxWidth: "60ch", fontSize: 14.5, color: "#F5E6B3", lineHeight: 1.6 }}>
          We learn how jailbreaks work so we can build better locks, not so we can break more doors.
        </p>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}>
          Learn. Verify. Build honestly.
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--muted)", marginTop: 2 }}>
            - WAVELORD TECH / Viresh Singh / Wavelord
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
          <button type="button" className="ghost" onClick={onBackToPart2} style={{ minHeight: 44, padding: "0 16px", fontSize: 13.5 }}>
            ← Back to Part 2: Protect Yourself
          </button>
          <button type="button" className="primary" onClick={onBackToPart1} style={{ minHeight: 44, padding: "0 16px", fontSize: 13.5 }}>
            ↺ Back to Part 1: How Big Apps Track
          </button>
        </div>
      </section>
    </div>
  );
}
