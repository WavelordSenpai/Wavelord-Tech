import type { Device3DId } from "./devices3d";

export interface BreakItScenario {
  partId: string;
  actionLabel: string;
  symptomTitle: string;
  statusMetric: string;
  metricAccent: "red" | "amber" | "purple";
  effectType: "overheat" | "blackout" | "nosignal" | "crash" | "noaudio" | "nopower" | "jam";
  whatHappens: string;
  realLifeLesson: string;
  fixTip: string;
}

export const BREAK_IT_SCENARIOS: Record<Device3DId, BreakItScenario> = {
  laptop: {
    partId: "fan",
    actionLabel: "Remove Quiet Fan",
    symptomTitle: "THERMAL THROTTLING • 98°C",
    statusMetric: "CPU Temp: 98°C (DANGER)",
    metricAccent: "red",
    effectType: "overheat",
    whatHappens:
      "Heat traps inside the thin shell. Within minutes, the CPU slows itself down to survive, video stutters, and Windows suddenly shuts off.",
    realLifeLesson:
      "Dust-clogged fans in Trinidad's heat feel exactly like a 'slow old laptop.' A simple clean + thermal paste brings it back to life.",
    fixTip: "Never use laptops flat on beds/pillows. Blow dust out of the vents every 6–12 months.",
  },
  cpu: {
    partId: "cooler",
    actionLabel: "Remove CPU Cooler & Paste",
    symptomTitle: "OVERHEAT SHUTDOWN • 105°C",
    statusMetric: "TJMax Hit: Auto Power Off",
    metricAccent: "red",
    effectType: "overheat",
    whatHappens:
      "A bare silicon die heats up in under 3 seconds. The motherboard triggers an emergency hard power-off to save the chip from burning out.",
    realLifeLesson:
      "Even a TT$3,000 CPU is useless without proper cooling and fresh thermal paste between the IHS lid and heatsink.",
    fixTip: "Always apply a pea-sized drop of thermal paste and lock down all cooler screws evenly.",
  },
  keyboard: {
    partId: "pcb",
    actionLabel: "Unplug Controller PCB",
    symptomTitle: "NO KEYS RESPONDING",
    statusMetric: "USB Input: Disconnected",
    metricAccent: "amber",
    effectType: "nopower",
    whatHappens:
      "Pressing switches clicks nicely, but zero letters reach Windows because the brain chip isn't scanning the key matrix.",
    realLifeLesson:
      "Spilled juice or a loose USB-C cable often kills keyboard input even when every physical switch looks perfect.",
    fixTip: "Try a known-good USB cable first before throwing out a mechanical keyboard.",
  },
  mouse: {
    partId: "sensor",
    actionLabel: "Block Optical Sensor",
    symptomTitle: "CURSOR FROZEN",
    statusMetric: "Tracking: 0 DPI",
    metricAccent: "amber",
    effectType: "nosignal",
    whatHappens:
      "Clicks still work, but the arrow on screen refuses to move because the underside camera can't photograph the desk surface.",
    realLifeLesson:
      "Hair, dust, or shiny glass desks confuse optical sensors — making people think their mouse is broken.",
    fixTip: "Flip the mouse over, clean the sensor lens gently with a dry cotton swab, and use a matte mousepad.",
  },
  monitor: {
    partId: "backlight",
    actionLabel: "Cut Backlight LEDs",
    symptomTitle: "DIM BLACK SCREEN",
    statusMetric: "Brightness: 0 nits",
    metricAccent: "red",
    effectType: "blackout",
    whatHappens:
      "The LCD still draws Windows, but with no light behind it the screen looks completely dead — shine a phone flashlight at it and you'll faintly see icons!",
    realLifeLesson:
      "Many 'dead monitors' only have a failed backlight fuse or LED strip, which costs way less to repair than buying new.",
    fixTip: "Test with a phone flashlight held close to the glass before paying for a full panel swap.",
  },
  headphones: {
    partId: "driver",
    actionLabel: "Disconnect Speaker Driver",
    symptomTitle: "ONE SIDE SILENT",
    statusMetric: "Audio Output: 0 dB (L)",
    metricAccent: "amber",
    effectType: "noaudio",
    whatHappens:
      "Bluetooth connects normally and the LED turns blue, yet one ear is totally silent because no tiny coil is vibrating the diaphragm.",
    realLifeLesson:
      "When one ear goes quiet, it's usually a snapped wire inside the headband hinge or sweat corrosion — not your phone.",
    fixTip: "Avoid bending headphones by pulling only one earcup off your head.",
  },
  speakers: {
    partId: "amp",
    actionLabel: "Bypass Amplifier Board",
    symptomTitle: "WHISPER QUIET / NO SOUND",
    statusMetric: "Power Output: 0W RMS",
    metricAccent: "amber",
    effectType: "noaudio",
    whatHappens:
      "Audio enters the AUX/Bluetooth input fine, but without the amplifier boosting tiny millivolts into real wattage, the woofer barely moves.",
    realLifeLesson:
      "Buzzing, crackling, or dead powered speakers almost always trace back to the amp board or wall adapter — not the speaker cones.",
    fixTip: "Always use a surge protector in Trinidad to protect speaker amp boards from power spikes.",
  },
  phone: {
    partId: "battery",
    actionLabel: "Pull Out Battery",
    symptomTitle: "PHONE WON'T POWER ON",
    statusMetric: "Power Rail: 0.0V",
    metricAccent: "red",
    effectType: "nopower",
    whatHappens:
      "The phone instantly dies, refuses to boot even when plugged in on most models, and loses clock memory.",
    realLifeLesson:
      "If your phone jumps from 30% to 1%, shuts off randomly, or pushes the screen up, the battery is worn or swollen (fire risk!).",
    fixTip: "Replace swollen batteries immediately — never puncture or press them down.",
  },
  chair: {
    partId: "gaslift",
    actionLabel: "Fail Class 4 Gas Lift",
    symptomTitle: "CHAIR SINKS RANDOMLY",
    statusMetric: "Cylinder Seal: Leaking",
    metricAccent: "amber",
    effectType: "jam",
    whatHappens:
      "Every time you sit down, the seat slowly drops to the bottom because nitrogen pressure escapes past the worn hydraulic seal.",
    realLifeLesson:
      "Cheap chairs drop and wobble within 6 months. Class 4 steel gas lifts are standard for safe, long-term daily seating.",
    fixTip: "Gas cylinders are replaceable parts — you don't need to throw away a good chair frame.",
  },
  vrheadset: {
    partId: "pancake",
    actionLabel: "Remove Pancake Lenses",
    symptomTitle: "UNREADABLE BLURRY VISION",
    statusMetric: "Focus: OUT OF FOCUS",
    metricAccent: "red",
    effectType: "blackout",
    whatHappens:
      "Without pancake lenses bending light cleanly from the tiny LCD panels, your eyes sit 2cm from a screen and can only see a blurry glowing smear.",
    realLifeLesson:
      "Sunlight shining into VR lenses acts like a magnifying glass and permanently burns dead yellow spots onto the LCD panels!",
    fixTip: "Never leave a VR headset facing a window or direct sun, and wipe lenses with dry microfiber only.",
  },
  tablet: {
    partId: "battery",
    actionLabel: "Degrade 7,040mAh Battery",
    symptomTitle: "FAST DRAIN • 2HR SCREEN",
    statusMetric: "Battery Health: 42%",
    metricAccent: "red",
    effectType: "nopower",
    whatHappens:
      "The tablet dies rapidly during video calls or YouTube, dims the screen early, and warms up heavily while charging.",
    realLifeLesson:
      "Keeping a tablet plugged in at 100% overnight in hot weather speeds up chemical wear. Stopping around 80–85% doubles lifespan.",
    fixTip: "Turn on 'Protect Battery' (80/85% cap) in Samsung/Android settings.",
  },
  smartwatch: {
    partId: "sensors",
    actionLabel: "Block Optical HR Sensor",
    symptomTitle: "NO HEART RATE / SLEEP DATA",
    statusMetric: "PPG Signal: Lost",
    metricAccent: "amber",
    effectType: "nosignal",
    whatHappens:
      "Green LEDs keep flashing, but sweat, lotion, or a loose strap stops reflected light from reaching the sensor — readings drop out completely.",
    realLifeLesson:
      "Water resistance ≠ waterproof forever. Saltwater, hot showers, and soap eat away watch seals over time.",
    fixTip: "Rinse with fresh water after beach trips and tighten the strap snugly during workouts.",
  },
  router: {
    partId: "antennas",
    actionLabel: "Detach Wi-Fi Antennas",
    symptomTitle: "SIGNAL DROPPED • 1 BAR",
    statusMetric: "5GHz Range: -88 dBm",
    metricAccent: "red",
    effectType: "nosignal",
    whatHappens:
      "Wi-Fi drops from 5 bars to 1 bar even in the next room, ping spikes past 250ms, and GeForce NOW / Zoom freezes constantly.",
    realLifeLesson:
      "Putting a router behind the TV, inside a cupboard, or in a house corner cuts range just like breaking off its antennas!",
    fixTip: "Keep antennas vertical, place the router high in the center of the home, and plug gaming/work PCs into LAN Ethernet.",
  },
  ps5: {
    partId: "liquidmetal",
    actionLabel: "Dry Out Liquid Metal",
    symptomTitle: "PS5 OVERHEAT SHUTDOWN",
    statusMetric: "APU Hotspot: 102°C",
    metricAccent: "red",
    effectType: "overheat",
    whatHappens:
      "The cooling fan roars like a jet engine, then the PS5 flashes an overheating warning and shuts down mid-match.",
    realLifeLesson:
      "Blocking the back vents inside a tight TV cabinet or letting dust pack the heatsink makes liquid metal dry out unevenly.",
    fixTip: "Give the PS5 at least 4 inches of open breathing room on every side and vacuum dust catchers gently.",
  },
  drone: {
    partId: "propellers",
    actionLabel: "Damage 1 Propeller",
    symptomTitle: "UNBALANCED • CRASH RISK",
    statusMetric: "Lift Balance: CRITICAL",
    metricAccent: "red",
    effectType: "crash",
    whatHappens:
      "The drone tilts violently, buzzes loudly, shakes the 3-axis gimbal video, and can flip straight into the ground mid-hover.",
    realLifeLesson:
      "Even a tiny hairline crack on one plastic blade ruins lift balance. Always inspect all 4 props before takeoff — and follow Trinidad TTCAA rules!",
    fixTip: "Replace chipped propellers in matched pairs immediately before flying again.",
  },
  printer: {
    partId: "cartridges",
    actionLabel: "Dry Out Ink Cartridges",
    symptomTitle: "STREAKED / BLANK PAGES",
    statusMetric: "Nozzle Flow: Clogged",
    metricAccent: "amber",
    effectType: "jam",
    whatHappens:
      "Paper feeds through smoothly, motors whirr normally, yet pages come out faded, streaked with missing lines, or totally blank.",
    realLifeLesson:
      "Cheap TT$400 inkjet printers profit by selling expensive tiny cartridges that dry out if you skip printing for 2 weeks.",
    fixTip: "Print 1 color test page weekly — or buy a Laser/Ink Tank printer if you print documents often.",
  },
  tv: {
    partId: "backlight",
    actionLabel: "Kill Backlight LEDs",
    symptomTitle: "SOUND WORKS • NO PICTURE",
    statusMetric: "Panel Glow: 0%",
    metricAccent: "red",
    effectType: "blackout",
    whatHappens:
      "You still hear Netflix or PS5 audio clearly, and buttons beep, yet the entire 55-inch screen looks pitch black.",
    realLifeLesson:
      "TV backlight strips run hot in humid rooms — surge spikes kill them fast. A good voltage protector saves the whole TV.",
    fixTip: "Turn brightness down slightly from 100% max and turn off 'Motion Smoothing' for crisp movies and games.",
  },
};
