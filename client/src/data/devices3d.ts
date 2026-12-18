import type { Level } from "../../../shared/types";

export type Device3DId =
  | "laptop"
  | "cpu"
  | "keyboard"
  | "mouse"
  | "monitor"
  | "headphones"
  | "speakers";

export type ThreeFinish = "silver" | "gold";
export type CpuPowerProfile = "u-series" | "h-series";

export interface DevicePartSpec {
  id: string;
  shortLabel: string;
  calloutOffset: [number, number, number];
  calloutExplode: [number, number, number];
  accent: string;
  /** Disassembled caption per level */
  levelLabels: Record<Level, string>;
  levelTitles: Record<Level, string>;
  categoryBadge: string;
  beginner: string;
  intermediate: string;
  expert: string;
  whatItIs: string;
  whatBreaks: string;
  howToCheck: string;
  traditionalVsModern?: string;
  expertSpecs?: string;
}

export interface Device3DMeta {
  id: Device3DId;
  route: string;
  name: string;
  navLabel: string;
  subtitle: string;
  badge: string;
  /** Single clean surface caption shown in Assembled Mode (0% - 20% Explode) */
  surfaceLabels: Record<Level, string>;
  lessonBanner?: {
    title: string;
    points: { label: string; detail: string; accent: string }[];
  };
  parts: DevicePartSpec[];
}

export const DEVICES_3D: Record<Device3DId, Device3DMeta> = {
  laptop: {
    id: "laptop",
    route: "/3d-laptop",
    name: "Exploded Ideal Laptop",
    navLabel: "Laptop",
    subtitle: '15.6" FHD IPS • i5 U / Ryzen 5 5500U • 2×8GB DDR4 • 512GB NVMe • 50Wh • 1 Quiet Fan',
    badge: "U = Cool & Quiet (No RTX Gaming Bulk)",
    surfaceLabels: {
      beginner: 'Laptop — Clear 15.6" screen and cool U-chip for quiet daily work.',
      intermediate: 'Laptop — 15.6" FHD, i5 U, 16GB, 512GB NVMe',
      expert: 'Laptop — 15.6" 1080p IPS • 15W U-SoC • 2×8GB DDR4 + PCIe NVMe',
    },
    parts: [
      {
        id: "screen",
        shortLabel: '15.6" FHD IPS + Webcam',
        calloutOffset: [0, 0.95, -0.82],
        calloutExplode: [0, 1.5, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: 'Screen & Webcam — Shows crisp work windows',
          intermediate: '15.6" FHD 1920×1080 IPS + Webcam',
          expert: '15.6" 1080p IPS • 30-pin eDP + UVC Cam',
        },
        levelTitles: {
          beginner: '15.6" Clear IPS Screen & Webcam',
          intermediate: '15.6" FHD 1920×1080 IPS + Built-In Webcam',
          expert: '15.6" 1920×1080 Matte IPS + eDP 30-Pin & Webcam',
        },
        categoryBadge: "Display • FHD 1920×1080 IPS",
        beginner:
          "Your main window into Windows. Full HD IPS keeps text crisp and easy to read from any angle, with a built-in webcam up top.",
        intermediate:
          "1920×1080 IPS matte panel prevents cheap TN wash-out and cramped 768p screens, with integrated webcam + dual mics.",
        expert:
          "15.6-inch matte IPS LCD driven over 30-pin eDP lanes with USB UVC camera harness inside the hinge clutch.",
        whatItIs: "15.6-inch 1920×1080 IPS matte display panel + top bezel webcam.",
        whatBreaks:
          "Opening the lid by one corner cracks plastic hinge mounts; frayed hinge cables cause flicker or black screen.",
        howToCheck:
          "Show white, black, and blue screens for dead pixels, then slowly open/close the lid to test hinge stiffness.",
        traditionalVsModern: "Older laptops used blurry 768p TN panels; modern work laptops use crisp 1080p IPS.",
        expertSpecs: "Interface: eDP 1.2 (30-pin) • Resolution: 1920×1080 • Surface: Anti-glare matte IPS",
      },
      {
        id: "keyboard",
        shortLabel: "Backlit Keyboard + Numpad",
        calloutOffset: [-0.85, 0.14, 0.1],
        calloutExplode: [0, 0.86, 0],
        accent: "#7B2CFF",
        levelLabels: {
          beginner: "Backlit Keyboard — Type easily in dim light",
          intermediate: "Backlit Keyboard + Full Number Pad",
          expert: "Scissor Deck + Numpad • ZIF Ribbon + LED",
        },
        levelTitles: {
          beginner: "Light-Up Keyboard + Number Pad",
          intermediate: "Backlit Keyboard with Full Number Pad",
          expert: "Backlit Scissor-Switch Deck + Integrated Numpad",
        },
        categoryBadge: "Input • Backlit + Numpad",
        beginner:
          "Glowing keys let you type comfortably at night, and the right-side Number Pad speeds up math, trading sizes, and passwords.",
        intermediate:
          "LED-backlit scissor-switch keyboard with dedicated 4-column numpad and precision touchpad.",
        expert:
          "Low-travel scissor membrane matrix with PWM LED backlight ribbon and ZIF palmrest connectors.",
        whatItIs: "Backlit typing deck with full right-side number pad + precision touchpad.",
        whatBreaks: "Spilled drinks short key rows; crumbs snap fragile plastic key clips.",
        howToCheck: "Open Notepad and press every single key including the full Numpad and Fn backlight toggle.",
        expertSpecs: "Interface: Internal ZIF FFC ribbon + PS/2/I2C HID • Backlight: 5V PWM LED",
      },
      {
        id: "cooling",
        shortLabel: "1 Quiet Fan + Heat Pipe",
        calloutOffset: [0.85, 0.12, -0.48],
        calloutExplode: [0, 0.62, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "1 Quiet Fan — Keeps U-chip cool silently",
          intermediate: "1 Quiet Fan + Copper Heat Pipe (U-Series)",
          expert: "1× PWM Blower + Heat Pipe • 15W TDP",
        },
        levelTitles: {
          beginner: "1 Quiet Fan + Copper Pipe (Not 2 Gaming Fans)",
          intermediate: "Single Quiet Fan + Copper Heat Pipe (U-Series)",
          expert: "Single 5V Blower Fan + Sintered Copper Heat Pipe",
        },
        categoryBadge: "Cooling • 1 Quiet Fan Only",
        beginner:
          "Because a U-series chip runs cool on ~15W, it needs only ONE quiet fan and a copper pipe — never two roaring gaming fans!",
        intermediate:
          "Flat copper heat pipe moves warmth from the U-series CPU to an aluminum fin stack cooled by one quiet blower fan.",
        expert:
          "Single 5V PWM radial blower paired with sintered copper heat pipe sized for 15W sustained thermal loads.",
        whatItIs: "Single low-noise cooling fan paired with one flat copper heat pipe.",
        whatBreaks: "Lint clogs exhaust fins like felt; dried paste after 3–4 years raises fan noise.",
        howToCheck: "Listen near the vent during a 1080p/4K video: airflow should sound smooth, never grinding.",
        traditionalVsModern: "RTX gaming laptops blast 2 big fans; U-series work laptops stay calm with 1.",
        expertSpecs: "Cooling budget: 15W–28W cTDP • Interface: 4-pin 5V PWM fan header",
      },
      {
        id: "ram",
        shortLabel: '2×8GB DDR4 ("Counter Space")',
        calloutOffset: [-0.62, 0.1, -0.05],
        calloutExplode: [0, 0.42, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: 'RAM ("Counter Space") — Holds open apps',
          intermediate: '2× 8GB DDR4 = 16GB ("Counter Space")',
          expert: '2× 8GB DDR4-3200 SO-DIMM • Dual-Ch',
        },
        levelTitles: {
          beginner: '2× 8GB RAM = 16GB ("Counter Space")',
          intermediate: '2× 8GB DDR4 SO-DIMM = 16GB ("Counter Space")',
          expert: '2× 8GB DDR4-3200 Dual-Channel ("Counter Space")',
        },
        categoryBadge: "Counter Space • 16GB Total",
        beginner:
          "RAM is your kitchen 'Counter Space' — enough space for dozens of browser tabs, video calls, and charts without slowing down.",
        intermediate:
          "Two matching 8GB DDR4 sticks run in dual-channel mode (16GB total) for snappy multitasking.",
        expert:
          "2× 260-pin DDR4-3200 SO-DIMM modules in 128-bit dual-channel slots; user-replaceable unlike soldered LPDDR.",
        whatItIs: "Two removable 8GB DDR4 memory sticks totaling 16GB.",
        whatBreaks: "Loose latch after a drop causes no-boot; faulty RAM blocks trigger Blue Screens.",
        howToCheck: "Check Task Manager > Performance > Memory: confirm 16.0 GB and 'Slots used: 2 of 2'.",
        expertSpecs: "Socket: 260-pin SO-DIMM • Bus: Dual-Channel 128-bit DDR4-3200 (1.2V)",
      },
      {
        id: "ssd",
        shortLabel: '512GB NVMe ("Cupboard")',
        calloutOffset: [0.64, 0.08, 0.12],
        calloutExplode: [0, 0.3, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: '512GB SSD ("Cupboard") — Saves files fast',
          intermediate: '512GB NVMe SSD ("Cupboard")',
          expert: '512GB M.2 2280 NVMe • PCIe Gen4 x4',
        },
        levelTitles: {
          beginner: '512GB NVMe SSD ("Cupboard")',
          intermediate: '1× 512GB M.2 NVMe SSD ("Cupboard")',
          expert: '1× 512GB PCIe M.2 2280 NVMe SSD ("Cupboard")',
        },
        categoryBadge: "Cupboard • 512GB NVMe",
        beginner:
          "Storage is your 'Cupboard' where files, Windows, and apps stay saved forever. NVMe SSDs boot in ~10 seconds.",
        intermediate:
          "512GB M.2 NVMe solid-state drive delivers 2,000–3,500+ MB/s reads with zero spinning parts.",
        expert:
          "M.2 2280 Key-M PCIe Gen3/Gen4 x4 NVMe solid-state stick fastened by one M2×3 screw.",
        whatItIs: "1× 512GB high-speed M.2 NVMe solid-state storage stick.",
        whatBreaks: "NAND flash cells wear out after extreme writes or failing controllers go read-only.",
        howToCheck: "Check SMART health (`Get-PhysicalDisk` or CrystalDiskInfo): confirm Healthy & 512GB.",
        traditionalVsModern: "Spinning HDDs took 2+ minutes to boot; NVMe sticks load in ~10 seconds.",
        expertSpecs: "Form factor: M.2 2280 Key-M • Protocol: NVMe over PCIe x4",
      },
      {
        id: "wifi",
        shortLabel: "WiFi 6 Card",
        calloutOffset: [-1.05, 0.05, -0.45],
        calloutExplode: [0, 0.24, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "WiFi 6 Card — Fast wireless & Bluetooth",
          intermediate: "WiFi 6 (802.11ax) + BT 5.2 Card",
          expert: "M.2 2230 Key-E • WiFi 6 + BT 5.2",
        },
        levelTitles: {
          beginner: "WiFi 6 Wireless + Bluetooth Card",
          intermediate: "Socketed WiFi 6 (802.11ax) + Bluetooth 5.2",
          expert: "M.2 2230 Key-E WiFi 6 (AX) + Dual MHF4",
        },
        categoryBadge: "Wireless • WiFi 6",
        beginner:
          "Connects smoothly to modern Wi-Fi routers and Bluetooth headsets even in crowded apartments.",
        intermediate:
          "M.2 2230 WiFi 6 module supports 5 GHz 160MHz channels, WPA3 security, and Bluetooth 5.2.",
        expert:
          "802.11ax 2×2 MU-MIMO card with micro-coax MHF4 antenna leads routed into the screen frame.",
        whatItIs: "Removable M.2 WiFi 6 + Bluetooth wireless adapter.",
        whatBreaks: "Tiny antenna snaps pop loose during repairs or cheap cards drop after sleep.",
        howToCheck: "Check Device Manager > Network Adapters for WiFi 6 and test 5 GHz Wi-Fi + Bluetooth.",
        expertSpecs: "Slot: M.2 2230 Key-E • Antenna: 2× MHF4 IPEX micro-coax",
      },
      {
        id: "motherboard",
        shortLabel: "i5 U / Ryzen 5 5500U Board",
        calloutOffset: [-0.08, 0.05, -0.34],
        calloutExplode: [0, 0.05, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Motherboard — Holds U-chip brain safely",
          intermediate: "Motherboard w/ i5 U / Ryzen 5 5500U",
          expert: "Mainboard • 15W U-SoC + Dual SO-DIMM",
        },
        levelTitles: {
          beginner: "Motherboard + Cool U-Series CPU",
          intermediate: "Motherboard w/ i5 U-Series or Ryzen 5 5500U / 5600U",
          expert: "System PCB w/ 15W U-Series SoC & Dual SO-DIMM",
        },
        categoryBadge: "U = Cool • Quiet • Low Power",
        beginner:
          "The highway board holding an Intel i5 'U' or Ryzen 5 5500U brain — 'U' stays cool, quiet, and battery-friendly.",
        intermediate:
          "15W U-series SoC delivers crisp performance for work, trading, and calls without bulky hot gaming GPUs.",
        expert:
          "Multi-layer PCB housing 15W cTDP U-series SoC, VRM phases, dual DDR4 slots, and M.2 NVMe bay.",
        whatItIs: "Main circuit board with Intel i5 U-series or AMD Ryzen 5 5500U/5600U.",
        whatBreaks: "Liquid spills corrode power ICs; loose screws inside the chassis short traces.",
        howToCheck: "Open System > About to confirm CPU ends in 'U' (not hot power-hungry suffixes).",
        expertSpecs: "TDP: 15W nominal • Package: BGA FCBGA/FP6 • iGPU: Iris Xe / Vega",
      },
      {
        id: "ports",
        shortLabel: "HDMI + USB-C + 2×USB-A + Jack",
        calloutOffset: [1.3, 0.0, -0.15],
        calloutExplode: [0, -0.22, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Side Ports — Plug monitors, USBs & earbuds",
          intermediate: "HDMI + USB-C + 2× USB-A + 3.5mm Jack",
          expert: "I/O: HDMI + USB-C PD/DP + 2× USB-A + TRRS",
        },
        levelTitles: {
          beginner: "Side Plugs (HDMI, USB-C, 2× USB-A, Earbuds)",
          intermediate: "Full Ports: HDMI + USB-C + 2× USB-A + Headphone Jack",
          expert: "Side I/O Cluster: HDMI, USB-C, 2× USB 3.2 Type-A, 3.5mm Jack",
        },
        categoryBadge: "Ports • No Dongles Needed",
        beginner:
          "Direct plugs for big HDMI monitors, modern USB-C cables, 2 USB drives/mice, and real wired headphones.",
        intermediate:
          "Built-in HDMI display out, USB-C port, dual USB-A ports, and 3.5mm combo audio jack.",
        expert:
          "SMT/through-hole HDMI, Type-C Alt-Mode DP/PD, dual USB 3.2 Type-A, and CTIA TRRS receptacles.",
        whatItIs: "HDMI + USB-C + 2× USB-A + 3.5mm headphone/mic combo jack.",
        whatBreaks: "Yanked cables loosen USB-C solder joints or bend plastic USB-A tongues.",
        howToCheck: "Plug in a USB drive, earbuds, and HDMI cable — confirm snug fit with zero wobble.",
        expertSpecs: "Video out: HDMI + USB-C DP Alt-Mode • Audio: 3.5mm CTIA TRRS",
      },
      {
        id: "speakers",
        shortLabel: "Stereo Speakers",
        calloutOffset: [-1.06, -0.02, 0.56],
        calloutExplode: [0, -0.45, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Stereo Speakers — Play clear call audio",
          intermediate: "Dual Stereo Speakers (2× 2W)",
          expert: "2× 2W 4Ω Stereo Micro-Drivers",
        },
        levelTitles: {
          beginner: "Left & Right Built-In Speakers",
          intermediate: "Dual Stereo Acoustic Chambers",
          expert: "Left/Right 4Ω 2W Micro-Drivers",
        },
        categoryBadge: "Audio • Stereo",
        beginner:
          "Two speakers mounted on soft rubber grommets so voices sound clean without rattling the case.",
        intermediate: "Left and right 2W stereo chambers isolated with silicone mounts.",
        expert: "Sealed polymer speaker enclosures driven by motherboard Realtek/SmartAmp codec.",
        whatItIs: "Dual left + right stereo laptop speaker chambers.",
        whatBreaks: "Blasting 100% bass tears thin cones causing crackling.",
        howToCheck: "Play voice audio at 80% volume and verify both left and right sound clear.",
        expertSpecs: "Impedance: 4Ω • Power: 2× 2W RMS • Header: 4-pin JST",
      },
      {
        id: "battery",
        shortLabel: '50Wh Battery ("Gas Tank")',
        calloutOffset: [0, -0.02, 0.54],
        calloutExplode: [0, -0.76, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: '50Wh Battery ("Gas Tank") — Powers hours away',
          intermediate: '50Wh Li-Ion Battery ("Gas Tank")',
          expert: '50Wh 3-Cell Prismatic Li-Ion • SMBus',
        },
        levelTitles: {
          beginner: '50Wh Battery ("Gas Tank")',
          intermediate: '50Wh 3-Cell Li-Ion Battery ("Gas Tank")',
          expert: '50Wh Prismatic Li-Ion Pack w/ SMBus ("Gas Tank")',
        },
        categoryBadge: "Gas Tank • 50Wh",
        beginner:
          "Your 'Gas Tank'! With a cool 15W U-chip, 50Wh powers 7–9 hours of everyday browsing and work.",
        intermediate:
          "50Wh lithium-ion battery delivers all-day endurance while keeping laptop weight light.",
        expert:
          "50Wh smart fuel-gauge Li-Ion battery reporting Design vs Full Charge capacity over SMBus.",
        whatItIs: "50Wh internal rechargeable lithium-ion battery pack.",
        whatBreaks: "Heat lowers capacity or causes swollen cells pushing up the touchpad.",
        howToCheck: "Run `powercfg /batteryreport` and check Full Charge is 80%+ of 50,000 mWh.",
        expertSpecs: "Capacity: 50Wh (≈11.55V 4330mAh) • Telemetry: SMBus / ACPI",
      },
      {
        id: "chassis",
        shortLabel: "Bottom Cover + Screws",
        calloutOffset: [0.95, -0.08, 0.72],
        calloutExplode: [0, -1.24, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Bottom Cover — Protects & opens to clean",
          intermediate: "Bottom Panel + Service Screws",
          expert: "Ventilated Bottom Shell • M2×3 Screws",
        },
        levelTitles: {
          beginner: "Protective Bottom Cover & Screws",
          intermediate: "Removable Bottom Panel + Standard Screws",
          expert: "Ventilated Bottom Chassis + M2 Machine Screws",
        },
        categoryBadge: "Serviceable Shell",
        beginner:
          "Uses removable screws instead of glue so you can easily open it to dust the fan or upgrade RAM later.",
        intermediate:
          "Bottom panel has raised feet and intake grille aligned directly under the single fan.",
        expert:
          "Bottom cover with intake perforation, EMI foil, and captive Phillips #0 M2 fasteners.",
        whatItIs: "Removable bottom protection cover + 10 service screws.",
        whatBreaks: "Over-tightened long screws punch bumps in the palmrest; missing feet block air.",
        howToCheck: "Flip laptop over: verify all rubber feet and screws are intact.",
        expertSpecs: "Fasteners: 10× M2 Phillips #0 • Intake: Perforated mesh grille",
      },
    ],
  },

  cpu: {
    id: "cpu",
    route: "/3d-cpu",
    name: "Exploded CPU Stack",
    navLabel: "CPU",
    subtitle: "IHS Lid → Silicon Die (The Cook) → Substrate/PCB → LGA Pads → Socket + Bracket",
    badge: "U = 15W Cool & Quiet • H/HX = Hot & Loud",
    surfaceLabels: {
      beginner: 'CPU — The "cook" chip inside that does all the thinking.',
      intermediate: "CPU — i5 U-Series (15W Cool), The Cook",
      expert: "CPU — 15W U-SoC vs 45W+ HX • IHS → Silicon Die → LGA Pads",
    },
    lessonBanner: {
      title: "Why U-Series Wins For Everyday Work & Battery",
      points: [
        {
          label: "U-Series = 15W, Cool, Long Battery",
          detail: "Examples: Intel i5-1235U, Ryzen 5 5500U / 5600U. Quiet 1-fan cooling and all-day battery.",
          accent: "#00FF88",
        },
        {
          label: "H / HX = Hot, Loud, Short Battery",
          detail: "45W–55W+ gaming chips need loud twin fans, run hot on your lap, and drain batteries fast.",
          accent: "#FF2D95",
        },
      ],
    },
    parts: [
      {
        id: "ihs",
        shortLabel: "IHS Metal Lid",
        calloutOffset: [-0.95, 0.34, 0],
        calloutExplode: [-0.2, 1.5, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "IHS Metal Lid — Shields chip & moves heat",
          intermediate: "IHS Metal Lid (Heat Spreader)",
          expert: "IHS Nickel-Copper Lid + STIM/TIM",
        },
        levelTitles: {
          beginner: "IHS Metal Lid (Top Heat Shield)",
          intermediate: "Integrated Heat Spreader (IHS) Metal Lid",
          expert: "Nickel-Plated Copper IHS + TIM Bond",
        },
        categoryBadge: "Layer 1 • Top Shield",
        beginner:
          "The shiny silver metal roof protecting the fragile chip below and spreading heat into your cooler.",
        intermediate:
          "Integrated Heat Spreader (IHS) spreads die heat across a wide flat surface for the heatsink.",
        expert:
          "Nickel-plated copper heat spreader bonded over the silicon die via thermal interface material.",
        whatItIs: "Top metal protective lid that transfers heat out of the chip.",
        whatBreaks: "Dried thermal paste stops heat leaving, spiking temperatures past 95°C.",
        howToCheck: "Read the laser-etched model — 'U' is 15W cool & quiet; 'H/HX' is 45W+ hot & loud.",
        expertSpecs: "Material: Nickel-plated Cu • Thermal path: Die → TIM/STIM → IHS → Cooler",
      },
      {
        id: "die",
        shortLabel: "Silicon Die (The Cook)",
        calloutOffset: [0.95, 0.2, 0],
        calloutExplode: [0.2, 0.88, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Die — The cook (does all thinking!)",
          intermediate: "Silicon Die — The Cook (All Cores)",
          expert: "Silicon Die • Execution Cores + L3 Cache",
        },
        levelTitles: {
          beginner: 'Silicon Die ("This is the cook — does all thinking")',
          intermediate: 'CPU Silicon Die ("This is the cook — does all thinking")',
          expert: 'Monolithic Silicon Die ("This is the cook — does all thinking")',
        },
        categoryBadge: "The Brain • Does All Thinking",
        beginner:
          "This is the cook — does all thinking! Billions of microscopic switches run every browser tab, chart, and app.",
        intermediate:
          "This is the cook — does all thinking. Houses CPU execution cores, fast L1/L2/L3 cache, and graphics/memory logic.",
        expert:
          "This is the cook — does all thinking! Monocrystalline silicon die containing P/E cores, ring bus, SRAM cache, and IMC.",
        whatItIs: "The actual thinking silicon brain chip in the heart of the CPU.",
        whatBreaks: "Years of 100°C thermal throttling or cracked corners during direct-die mounting.",
        howToCheck: "Check temp under load: U-series (15W) stays cool ~45–70°C; H/HX hits 90°C+.",
        expertSpecs: "TDP Class: 15W (U) vs 45W–55W (H/HX) • Architecture: Cores + IMC + iGPU",
      },
      {
        id: "substrate",
        shortLabel: "Substrate / PCB",
        calloutOffset: [-0.95, 0.08, 0],
        calloutExplode: [-0.2, 0.24, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Substrate PCB — Connects cook to contacts",
          intermediate: "Substrate / PCB + Micro Capacitors",
          expert: "ABF Package Substrate + MLCCs",
        },
        levelTitles: {
          beginner: "Green Circuit Base (Substrate / PCB)",
          intermediate: "Multi-Layer Substrate PCB + SMD Capacitors",
          expert: "Organic ABF Package Substrate + MLCC Array",
        },
        categoryBadge: "Layer 3 • Wiring",
        beginner:
          "The mini green circuit board carrying electricity and data from the silicon cook down to the gold contacts.",
        intermediate:
          "Multi-layer fiberglass substrate packed with microscopic copper traces and edge capacitors.",
        expert:
          "10–16 layer organic ABF PCB routing flip-chip micro-bumps down to LGA pad pitch.",
        whatItIs: "Multi-layer fiberglass mini board supporting the die and power capacitors.",
        whatBreaks: "Warped corners from uneven cooler pressure or knocked-off edge capacitors.",
        howToCheck: "Inspect edges under light to verify flat PCB with all tiny capacitors intact.",
        expertSpecs: "Stackup: 10–16 layer ABF • Decoupling: Edge MLCC SMD array",
      },
      {
        id: "pads",
        shortLabel: "LGA Gold Pads / Pins",
        calloutOffset: [0.95, 0.0, 0],
        calloutExplode: [0.2, -0.35, 0],
        accent: "#F3D778",
        levelLabels: {
          beginner: "Gold Pads — Carry power & data below",
          intermediate: "LGA Gold Contact Pads / Pins",
          expert: "LGA1700/AM5 ENIG Gold Contact Array",
        },
        levelTitles: {
          beginner: "Gold Contact Pads / Pins (Power & Data)",
          intermediate: "LGA Gold Contact Pads / Pin Matrix",
          expert: "Electroplated Gold LGA Pad Matrix",
        },
        categoryBadge: "Layer 4 • Contacts",
        beginner:
          "Hundreds of shiny gold pads on the bottom sending power in and data out to RAM, SSD, and screen.",
        intermediate:
          "Precision gold contact pads (LGA) — or pins on older CPUs — carrying memory, PCIe, and power rails.",
        expert:
          "ENIG gold contact pads partitioned into VCC power islands, DDR channels, and PCIe lanes.",
        whatItIs: "Grid of gold underside contacts (or pins) connecting CPU to motherboard.",
        whatBreaks: "Finger grease, smeared thermal paste, or bent pins prevent booting.",
        howToCheck: "Inspect the bottom: pads must be spotless mirror gold with zero paste.",
        expertSpecs: "Interface: LGA1700 / AM5 / Mobile BGA • Plating: ENIG gold",
      },
      {
        id: "socket",
        shortLabel: "Socket + Bracket",
        calloutOffset: [-0.95, -0.18, 0],
        calloutExplode: [-0.2, -1.04, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Socket + Bracket — Locks CPU flat & safe",
          intermediate: "Motherboard Socket + Retention Bracket",
          expert: "ZIF LGA Socket + ILM Clamp & Lever",
        },
        levelTitles: {
          beginner: "Motherboard Socket & Locking Bracket",
          intermediate: "ZIF Socket + Steel Retention Bracket & Lever",
          expert: "Surface-Mount LGA Socket + ILM Load Lever",
        },
        categoryBadge: "Layer 5 • Socket Mount",
        beginner:
          "The motherboard cradle with a metal frame and lever clamping the CPU gently onto tiny spring contacts.",
        intermediate:
          "ZIF (Zero Insertion Force) socket with keyed alignment notches and steel clamping frame.",
        expert:
          "LGA socket housing CuNiSi spring pins, keyed alignment tabs, and steel ILM load lever.",
        whatItIs: "Motherboard CPU cradle with spring pins, clamp bracket, and load lever.",
        whatBreaks: "Dropping anything into an open socket bends spring pins — #1 DIY board killer.",
        howToCheck: "Shine a flashlight at an angle across socket pins: all rows must gleam evenly.",
        expertSpecs: "Mechanism: ZIF ILM Steel Bracket • Contacts: Spring-loaded CuNiSi array",
      },
    ],
  },

  keyboard: {
    id: "keyboard",
    route: "/3d-keyboard",
    name: "Exploded Keyboard + Numpad",
    navLabel: "Keyboard",
    subtitle: "Keycaps (w/ Numpad) → Switches/Membrane → Stabilizers → PCB → Backlight → Battery/Cable → Case",
    badge: "Membrane vs Mechanical • Numpad",
    surfaceLabels: {
      beginner: "Keyboard — Glowing keys with a full Number Pad for fast typing.",
      intermediate: "Keyboard — Backlit + Numpad",
      expert: "Keyboard — NKRO Backlit Matrix + 4-Col Numpad • USB-C / Wireless",
    },
    parts: [
      {
        id: "keycaps",
        shortLabel: "Keycaps (w/ Numpad)",
        calloutOffset: [-0.45, 0.24, 0],
        calloutExplode: [0, 1.45, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Keycaps — Letters + fast trading Number Pad",
          intermediate: "Keycaps w/ Right-Side Numpad",
          expert: "ABS/PBT Keycaps + 4-Col Numpad",
        },
        levelTitles: {
          beginner: "Keycaps (With Number Pad For Fast Trading & Math)",
          intermediate: "Full-Size Keycap Set + Dedicated Number Pad",
          expert: "Molded Keycaps + Full Numpad Cluster",
        },
        categoryBadge: "Top Layer • Fast Numbers",
        beginner:
          "The plastic caps your fingers tap. A full Number Pad on the right is essential for fast order prices and spreadsheets!",
        intermediate:
          "Full-layout keycap set with top F-row and right-hand numeric keypad for rapid data entry.",
        expert:
          "Double-shot/laser-etched ABS or PBT keycaps mounted onto cross-stem switch actuators.",
        whatItIs: "Removable plastic key tops including full right-side Number Pad.",
        whatBreaks: "Glossy wear on frequent keys or crumbs wedging under keys causing stuck repeats.",
        howToCheck: "Gently shake upside down to clear dust; pull sticky caps with a wire puller and brush.",
        expertSpecs: "Material: Textured PBT / Double-shot ABS • Layout: Full 104-key + Numpad",
      },
      {
        id: "switches",
        shortLabel: "Switches / Membrane",
        calloutOffset: [0.75, 0.16, -0.15],
        calloutExplode: [0, 0.96, 0],
        accent: "#FF2D95",
        levelLabels: {
          beginner: "Switches — Sense each finger tap cleanly",
          intermediate: "Mechanical Switches / Membrane Sheet",
          expert: "50M MX Switches / 3-Layer PET Membrane",
        },
        levelTitles: {
          beginner: "Switches / Membrane Sheet (Membrane vs Mechanical)",
          intermediate: "Individual Mechanical Switches vs Membrane Dome Sheet",
          expert: "Tactile/Linear Switches vs Silicone-Dome Conductive Sheet",
        },
        categoryBadge: "Membrane vs Mechanical",
        beginner:
          "Membrane keyboards press a soft rubber mat (quiet & cheap). Mechanical keyboards give every key its own crisp spring switch.",
        intermediate:
          "Mechanical switches use gold crosspoint contacts inside individual housings; membrane uses one rubber dome sheet.",
        expert:
          "50M-cycle MX mechanical stems with coil springs vs 3-layer PET conductive matrix beneath silicone domes.",
        whatItIs: "Individual spring switches (mechanical) or rubber dome sheet (membrane).",
        whatBreaks: "Spills kill whole membrane rows; worn mechanical switches double-type ('chatter').",
        howToCheck: "Open an online Keyboard Tester and press every key once to ensure clean single registration.",
        traditionalVsModern: "Cheap membrane boards go in the trash after spills; hot-swap mechanical switches pop out in 5s.",
        expertSpecs: "Actuation: 45g–55g force @ 2.0mm • Durability: 50M+ (Mech) vs 5M (Membrane)",
      },
      {
        id: "stabilizers",
        shortLabel: "Stabilizers (Space/Enter)",
        calloutOffset: [-0.85, 0.12, 0.35],
        calloutExplode: [0, 0.54, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Stabilizers — Keep Spacebar & Enter level",
          intermediate: "Wire Stabilizers (Space / Enter / Shift)",
          expert: "Balanced Wire Stabilizers • 2u–6.25u",
        },
        levelTitles: {
          beginner: "Stabilizers (Stops Spacebar & Enter From Wobbling)",
          intermediate: "Metal Wire Stabilizers For Long Keys",
          expert: "Plate/PCB-Mounted Wire Stabilizers (Space/Enter/Shift)",
        },
        categoryBadge: "Anti-Wobble Bars",
        beginner:
          "Steel balance wires under Spacebar, Enter, and Shift so pressing either corner pushes the whole key down evenly.",
        intermediate: "Steel balance bars link left and right ends of wide keys to stop tilting.",
        expert: "Lubricated wire stabilizers + POM sliders balancing 2u–6.25u keycaps.",
        whatItIs: "Steel stabilizer wires under Spacebar, Enter, Backspace, and Shift.",
        whatBreaks: "Popped wire clips make Spacebar rattle noisily or stick down.",
        howToCheck: "Tap the far left and far right ends of Spacebar — both sides must sink evenly.",
        expertSpecs: "Sizes: 6.25u Spacebar, 2u/2.25u Modifiers • Mount: Plate or PCB clip/screw-in",
      },
      {
        id: "backlight",
        shortLabel: "Backlight LEDs",
        calloutOffset: [0.85, 0.08, 0.2],
        calloutExplode: [0, 0.15, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Backlight LEDs — Light keys up at night",
          intermediate: "Per-Key / Zone Backlight LEDs",
          expert: "PWM SMD LED Matrix • Shine-Through",
        },
        levelTitles: {
          beginner: "Backlight LEDs (Why Backlit Helps At Night)",
          intermediate: "SMD LED Backlight Layer (Night Typing)",
          expert: "PWM-Dimmed SMD LED Backlight Array",
        },
        categoryBadge: "Night Visibility",
        beginner:
          "Tiny LEDs shine through key letters so you can type cleanly at night without blinding room lights.",
        intermediate: "Surface-mount LEDs shine through clear housings and shine-through keycaps.",
        expert: "South/north-facing SMD LED matrix driven via PWM brightness controller.",
        whatItIs: "LED light array illuminating legends through each keycap.",
        whatBreaks: "Failed color channels or rapid wireless battery drain at 100% brightness.",
        howToCheck: "Set solid white backlight — every key should glow evenly with no dead LEDs.",
        expertSpecs: "Control: Hardware PWM dimming • Modes: White / RGB per-key",
      },
      {
        id: "pcb",
        shortLabel: "Keyboard PCB",
        calloutOffset: [-0.95, 0.02, -0.15],
        calloutExplode: [0, -0.22, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Keyboard Board — Sends keys to your PC",
          intermediate: "Keyboard Matrix PCB + Controller",
          expert: "NKRO FR-4 PCB + 1N4148 Diodes",
        },
        levelTitles: {
          beginner: "Keyboard Main Board (Sends Keystrokes To PC)",
          intermediate: "Keyboard Matrix PCB w/ Anti-Ghosting Diodes",
          expert: "Hot-Swap / Soldered N-Key Rollover (NKRO) PCB",
        },
        categoryBadge: "Logic Layer",
        beginner:
          "Reads every key press and shortcut combo cleanly and sends it straight to Windows.",
        intermediate: "Row-and-column diodes stop missed keys ('anti-ghosting') during rapid typing.",
        expert: "FR-4 PCB with per-key 1N4148 diodes supporting full NKRO + MCU scan engine.",
        whatItIs: "Main circuit board turning key taps into digital USB/Bluetooth key codes.",
        whatBreaks: "Liquid spills rust pads; careless switch pulling lifts hot-swap sockets.",
        howToCheck: "Hold both Shift keys while typing a sentence — anti-ghosting captures every letter.",
        expertSpecs: "Polling: 1000Hz USB / 125Hz BLE • Rollover: Full NKRO via matrix diodes",
      },
      {
        id: "power",
        shortLabel: "Battery / USB Cable",
        calloutOffset: [0.85, -0.02, -0.4],
        calloutExplode: [0, -0.62, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Battery / Cable — Powers & connects board",
          intermediate: "Li-Ion Battery / Detachable USB-C",
          expert: "Li-Ion Cell + Detachable USB-C / 2.4GHz",
        },
        levelTitles: {
          beginner: "Power Source: Wireless Battery or USB-C Cable",
          intermediate: "Internal Wireless Battery + Detachable USB-C Cable",
          expert: "Li-Ion Pack + ESD-Protected USB-C Daughterboard",
        },
        categoryBadge: "Power & Connection",
        beginner:
          "Wired keyboards never run dead; wireless ones carry a battery and plug in with modern USB-C to recharge.",
        intermediate: "Detachable USB-C daughterboard makes swapping damaged cords effortless.",
        expert: "2000–4000mAh Li-Ion pack + JST harness with tri-mode USB-C / 2.4GHz / BLE MCU.",
        whatItIs: "Power & data connection (rechargeable battery + detachable USB-C cable).",
        whatBreaks: "Hard-wired cheap cables fray at the strain relief; old batteries swell.",
        howToCheck: "Wiggle the USB-C plug gently while typing — connection must stay rock solid.",
        expertSpecs: "Modes: Wired USB-C + 2.4GHz + BT 5.1 • Battery: 3.7V Li-Ion JST",
      },
      {
        id: "case",
        shortLabel: "Bottom Case + Flip Feet",
        calloutOffset: [-0.6, -0.1, 0.45],
        calloutExplode: [0, -1.05, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Bottom Case — Holds rigid w/ tilt feet",
          intermediate: "Bottom Case + Pop-Out Tilt Feet",
          expert: "Lower Tray + Foam Dampener & Feet",
        },
        levelTitles: {
          beginner: "Bottom Case & Adjustable Tilt Feet",
          intermediate: "Sturdy Bottom Tray + Two-Stage Flip Feet",
          expert: "Weighted Lower Chassis w/ Rubber Pads & Angle Feet",
        },
        categoryBadge: "Base Chassis",
        beginner: "Keeps the keyboard stiff and non-slip on your desk with fold-out back angle feet.",
        intermediate: "Acoustic foam pad inside reduces hollow sound alongside silicone desk pads.",
        expert: "ABS/aluminum tray with poron acoustic foam and dual-stage flip feet.",
        whatItIs: "Sturdy lower frame, rubber desk grips, and adjustable back tilt feet.",
        whatBreaks: "Thin plastic kickstand feet snap if the keyboard is shoved sideways.",
        howToCheck: "Press center keys firmly — frame shouldn't sag or rattle.",
        expertSpecs: "Angles: 4° flat / 8°–11° flip feet • Acoustic: Silicone/Poron base dampener",
      },
    ],
  },

  mouse: {
    id: "mouse",
    route: "/3d-mouse",
    name: "Exploded Wireless Mouse",
    navLabel: "Mouse",
    subtitle: "Top Shell & Clicks → Scroll Encoder → Optical Sensor → PCB → Battery → Receiver & Feet",
    badge: "Sensor DPI • Scroll Wheel Cleaning",
    surfaceLabels: {
      beginner: "Mouse — Comfortable wireless pointer with smooth scroll wheel.",
      intermediate: "Mouse — Wireless Optical",
      expert: "Mouse — IR Optical Sensor (DPI) • 24-Step Encoder • 2.4GHz Dongle",
    },
    parts: [
      {
        id: "shell",
        shortLabel: "Top Shell + L/R Clicks",
        calloutOffset: [0, 0.25, 0],
        calloutExplode: [0, 1.35, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Top Shell — Left & Right click paddles",
          intermediate: "Top Shell + Primary Click Buttons",
          expert: "ABS Shell + Pre-Tensioned Plungers",
        },
        levelTitles: {
          beginner: "Top Shell & Left/Right Click Buttons",
          intermediate: "Ergonomic Top Cover + Click Plungers",
          expert: "Molded Top Chassis w/ Integrated Spring Click Paddles",
        },
        categoryBadge: "Top Layer • Clicks",
        beginner:
          "The curved cover you rest your hand on; its front paddles tap the click switches inside.",
        intermediate: "Ergonomic ABS cover with POM plungers for crisp consistent click feel.",
        expert: "Pre-tensioned hinged ABS click paddles hitting low-wear POM plungers.",
        whatItIs: "Top grip housing and left/right click paddles.",
        whatBreaks: "Worn plastic grooves under click paddles cause mushy clicks.",
        howToCheck: "Test single clicks slowly to confirm zero accidental double-clicks.",
        expertSpecs: "Shell: Matte ABS • Actuation: Pre-tensioned spring paddle",
      },
      {
        id: "wheel",
        shortLabel: "Scroll Wheel + Encoder",
        calloutOffset: [0.55, 0.16, -0.35],
        calloutExplode: [0, 0.9, -0.35],
        accent: "#FF2D95",
        levelLabels: {
          beginner: "Scroll Wheel — Rolls smoothly through pages",
          intermediate: "Scroll Wheel + Rotary Encoder",
          expert: "24-Step Rotary Encoder + Middle Click",
        },
        levelTitles: {
          beginner: "Scroll Wheel & Scroll Encoder (Why Pages Jump!)",
          intermediate: "Rubberized Scroll Wheel + Rotary Encoder",
          expert: "Scroll Wheel + Mechanical/Optical Rotary Encoder",
        },
        categoryBadge: "Scroll Mechanism",
        beginner:
          "Spins a tiny step counter (encoder) inside so web pages and charts scroll cleanly up or down.",
        intermediate: "Mechanical rotary encoder turns wheel clicks into digital steps plus middle click.",
        expert: "24-detent rotary quadrature encoder generating A/B phase pulses.",
        whatItIs: "Rubber-treaded wheel linked to a rotary encoder shaft.",
        whatBreaks: "Dust & hair wrap inside the encoder shaft, making pages jump backward when scrolling!",
        howToCheck: "Scroll slowly up/down — if it glitches backward, blow canned air or swab with isopropyl alcohol.",
        traditionalVsModern: "Mechanical encoders clog with lint; optical scroll wheels use light beams.",
        expertSpecs: "Resolution: 24 detents/rev quadrature • Failure mode: Contact oxidation",
      },
      {
        id: "pcb",
        shortLabel: "Main PCB + Switches",
        calloutOffset: [-0.65, 0.08, -0.25],
        calloutExplode: [0, 0.45, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Main Board — Click switches & thumb buttons",
          intermediate: "Main PCB + Click Switches & Side Buttons",
          expert: "2.4GHz MCU PCB + Microswitches",
        },
        levelTitles: {
          beginner: "Main Circuit Board & Click Switches + Side Buttons",
          intermediate: "Main PCB w/ L/R Microswitches & Thumb Side Buttons",
          expert: "2.4GHz Wireless MCU PCB + Tactile Microswitches",
        },
        categoryBadge: "Logic + Switches",
        beginner:
          "Holds the 'click!' switches, Back/Forward thumb buttons, and wireless sender chip.",
        intermediate: "Routes left/right/middle microswitches, side thumb buttons, and wireless MCU.",
        expert: "FR-4 PCB with low-latency 2.4GHz SoC, SPDT microswitches, and thumb daughterboard.",
        whatItIs: "Circuit board holding L/R click switches, thumb side buttons, and wireless MCU.",
        whatBreaks: "Oxidized copper leaf springs cause the famous 'double-click bug'.",
        howToCheck: "Hold-drag a box across the desktop — if it lets go mid-drag, the switch is worn.",
        expertSpecs: "Switches: SPDT tactile microswitches (10M–80M) • RF: 2.4GHz MCU",
      },
      {
        id: "sensor",
        shortLabel: "Optical Sensor + Lens",
        calloutOffset: [0.65, 0.04, 0.1],
        calloutExplode: [0, 0.05, 0.1],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Optical Sensor — Tracks movement (DPI speed)",
          intermediate: "Optical Sensor + Prism Lens (DPI)",
          expert: "IR CMOS Tracking Sensor • 400–16000 DPI",
        },
        levelTitles: {
          beginner: "Optical Sensor & Lens (What Sensor DPI Means)",
          intermediate: "High-Precision Optical Sensor + Prism Lens",
          expert: "CMOS Optical Navigation Sensor + Acrylic Lens Assembly",
        },
        categoryBadge: "DPI = Cursor Speed / Precision",
        beginner:
          "A tiny high-speed camera under the mouse! DPI sets cursor speed per inch moved (800–1600 DPI feels great for precision work).",
        intermediate: "IR LED + CMOS sensor reads desk surface texture without skipping pixels.",
        expert: "IR optical CMOS sensor (400–16000 DPI, 1000Hz polling) with collimating prism lens.",
        whatItIs: "Infrared LED, prism lens, and optical motion-tracking chip.",
        whatBreaks: "One tiny hair stuck across the bottom lens hole makes the cursor freeze or jump.",
        howToCheck: "Flip mouse over and inspect the bottom sensor hole for lint; gently blow clean.",
        traditionalVsModern: "Old mice had rubber trackballs that clogged; modern optical sensors track seamlessly.",
        expertSpecs: "DPI range: 800–16000 • Polling: 125Hz–1000Hz • Illumination: IR LED",
      },
      {
        id: "battery",
        shortLabel: "Battery (AA / Li-Ion)",
        calloutOffset: [-0.62, -0.02, 0.2],
        calloutExplode: [0, -0.36, 0.2],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Battery — Powers wireless freedom",
          intermediate: "AA / Li-Ion Wireless Battery",
          expert: "1.5V AA / 3.7V 500mAh Li-Ion Pouch",
        },
        levelTitles: {
          beginner: "Wireless Battery (AA or Built-In Rechargeable)",
          intermediate: "Wireless Power: AA Alkaline or 3.7V Li-Ion",
          expert: "3.7V Li-Ion Rechargeable Cell / 1.5V AA Bay",
        },
        categoryBadge: "Power • Weeks–Months",
        beginner:
          "Powers the sensor wirelessly — AA cells last months while USB-C Li-Ion mice recharge like phones.",
        intermediate: "Lightweight 3.7V Li-Ion pouch or replaceable AA battery balanced at center.",
        expert: "500mAh Li-Ion cell with NTC protection or 1.5V step-up DC boost converter.",
        whatItIs: "Internal rechargeable Li-Ion pouch or removable AA cell.",
        whatBreaks: "Leaked AA batteries corrode metal springs; old Li-Ion packs lose charge fast.",
        howToCheck: "Check battery compartment for green/white crust, or confirm rechargeable lasts days.",
        expertSpecs: "Voltage: 1.5V AA or 3.7V Li-Ion • Charge port: USB-C 5V",
      },
      {
        id: "receiver",
        shortLabel: "USB Receiver + Feet",
        calloutOffset: [0.58, -0.1, 0.45],
        calloutExplode: [0, -0.82, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "USB Receiver & Glide Feet — Connects & slides",
          intermediate: "USB Nano Receiver + PTFE Feet",
          expert: "2.4GHz USB Dongle + Bottom Shell + PTFE",
        },
        levelTitles: {
          beginner: "Bottom Cover, Glide Feet & Wireless USB Receiver",
          intermediate: "Bottom Shell + PTFE Skates + Stowed USB Receiver",
          expert: "Chassis Base + Low-Friction PTFE Skates & 2.4GHz Dongle",
        },
        categoryBadge: "Wireless + Smooth Glide",
        beginner:
          "Tiny USB dongle plugs into your PC for lag-free signal; white Teflon feet let the mouse glide effortlessly.",
        intermediate: "PTFE glide skates protect the underside while the 2.4GHz dongle stows inside.",
        expert: "Virgin-grade PTFE skates covering assembly screws + 2.4GHz HID USB nano dongle.",
        whatItIs: "Bottom housing, smooth PTFE glide skates, and 2.4GHz wireless USB dongle.",
        whatBreaks: "Losing the tiny USB dongle locks dongle-only mice; worn skates scratch desks.",
        howToCheck: "Confirm the USB receiver is tucked inside the bottom slot and skates aren't torn.",
        expertSpecs: "RF Link: 2.4GHz USB HID • Skates: Low-friction virgin PTFE",
      },
    ],
  },

  monitor: {
    id: "monitor",
    route: "/3d-monitor",
    name: 'Exploded 24" FHD IPS Monitor',
    navLabel: "Monitor",
    subtitle: '24" FHD 1920×1080 IPS Panel → Backlight → T-Con Driver → Power Board → HDMI/DP → VESA Stand',
    badge: "IPS vs TN • HDMI For Trading",
    surfaceLabels: {
      beginner: 'Monitor — Big 24" sharp screen that connects right to your laptop.',
      intermediate: 'Monitor — 24" FHD IPS',
      expert: 'Monitor — 23.8" 1080p IPS eDP • HDMI + DisplayPort • VESA 100×100',
    },
    parts: [
      {
        id: "panel",
        shortLabel: '24" FHD IPS Panel',
        calloutOffset: [-0.65, 0.65, 0.2],
        calloutExplode: [0, 0.35, 1.35],
        accent: "#00F0FF",
        levelLabels: {
          beginner: '24" IPS Panel — Sharp text & true colors',
          intermediate: '24" FHD 1920×1080 IPS Panel',
          expert: '24" 1080p IPS TFT Matrix • 178°',
        },
        levelTitles: {
          beginner: '24" Full HD IPS Screen (IPS vs TN & FHD vs HD)',
          intermediate: '24" FHD 1920×1080 IPS LCD Panel',
          expert: '23.8"/24" 1920×1080 IPS Liquid-Crystal Cell + Polarizers',
        },
        categoryBadge: "IPS vs TN • FHD vs HD",
        beginner:
          "IPS stays clear even from the side (cheap TN washes out!). Full HD (1920×1080) fits 2× more chart/browser room than 720p HD.",
        intermediate: "24-inch 1920×1080 IPS balances sharp text density and 178° wide viewing angles.",
        expert: "In-Plane Switching active-matrix TFT glass cell (1920×1080 @ 75Hz+) w/ matte polarizer.",
        whatItIs: "Liquid-crystal glass display panel displaying sharp 1920×1080 Full HD graphics.",
        whatBreaks: "Dead/stuck pixels, bright pressure marks, or cracked glass from gripping the screen.",
        howToCheck: "Run solid color Dead Pixel test and check from 45° side angle to prove true IPS.",
        traditionalVsModern: "Cheap TN screens invert colors if you slouch; IPS stays accurate everywhere.",
        expertSpecs: "Resolution: 1920×1080 FHD • Panel: IPS 178°/178° • Refresh: 60Hz–100Hz",
      },
      {
        id: "backlight",
        shortLabel: "Backlight Layer",
        calloutOffset: [0.75, 0.45, 0.1],
        calloutExplode: [0, 0.35, 0.85],
        accent: "#F3D778",
        levelLabels: {
          beginner: "Backlight — Lights up the glass screen",
          intermediate: "White LED Backlight + Diffuser Sheets",
          expert: "DC-Dimmed WLED Strip + PMMA Guide",
        },
        levelTitles: {
          beginner: "Backlight Layer (Lights Up The Picture)",
          intermediate: "LED Light Strip + Diffuser Optical Sheets",
          expert: "PMMA Light Guide Plate + Prism & Diffuser Stack",
        },
        categoryBadge: "Illumination Stack",
        beginner:
          "LCD glass makes no light of its own — white LEDs and glow diffuser sheets shine evenly behind it.",
        intermediate: "Prism optical sheets spread edge-lit white LEDs evenly across all 24 inches.",
        expert: "Flicker-free DC-dimmed WLED bar feeding acrylic light-guide plate and prism films.",
        whatItIs: "White LED strips + clear optical diffuser sheets lighting the LCD.",
        whatBreaks: "Half the screen goes dim if one LED rail dies or moisture stains the diffuser.",
        howToCheck: "View a plain white/grey page at low brightness — no dark streaks or flicker.",
        expertSpecs: "Illumination: Edge WLED • Dimming: Flicker-free DC current",
      },
      {
        id: "tcon",
        shortLabel: "T-Con Driver Board",
        calloutOffset: [-0.75, 0.1, 0],
        calloutExplode: [-0.45, 0.28, 0.35],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Driver Board — Turns video into pixels",
          intermediate: "T-Con Driver & Scalar Board",
          expert: "Scalar SoC + T-Con • LVDS / eDP",
        },
        levelTitles: {
          beginner: "Driver Board (Turns HDMI Signal Into Pixels)",
          intermediate: "T-Con Timing Controller & Main Scalar PCB",
          expert: "Scalar SoC + T-Con Timing Board (LVDS/eDP)",
        },
        categoryBadge: "Video Brain",
        beginner:
          "Translates incoming HDMI video from your laptop into millions of perfectly timed colored dots.",
        intermediate: "Decodes HDMI/DP signals, runs the screen menu (OSD), and drives row/column timings.",
        expert: "Scalar controller + T-Con PCB outputting synchronized gate/source clock flex signals.",
        whatItIs: "Timing & video processing board translating HDMI into pixel frames.",
        whatBreaks: "Colored vertical bars or half-screen distortion from loose/heat-damaged flex ribbons.",
        howToCheck: "Open the monitor's button menu (OSD) — text must be crisp with zero glitch lines.",
        expertSpecs: "Signal path: HDMI/DP → Scalar IC → T-Con LVDS/eDP → Gate/Source COFs",
      },
      {
        id: "powerboard",
        shortLabel: "Power Board + Brick",
        calloutOffset: [0.85, -0.15, -0.05],
        calloutExplode: [0.55, 0.22, -0.1],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Power Board — Feeds steady safe power",
          intermediate: "Power Regulation Board + AC/DC Brick",
          expert: "SMPS Power PCB + LED Current Driver",
        },
        levelTitles: {
          beginner: "Power Board + Power Brick (Steady Electricity)",
          intermediate: "Power Regulation PCB + 19V External Power Brick",
          expert: "Switch-Mode Power Supply + Constant-Current Backlight Driver",
        },
        categoryBadge: "Power Stage",
        beginner:
          "Turns wall power into clean low voltage. External power bricks are quick and cheap to swap if surges hit.",
        intermediate: "Converts AC wall power into steady 12V/5V logic and high-efficiency LED drive.",
        expert: "Isolated SMPS power stage + boost converter regulating LED backlight current.",
        whatItIs: "Internal power regulation PCB (and external 12V/19V power brick).",
        whatBreaks: "Bulging capacitors cause blinking power LEDs or 2-second blackouts.",
        howToCheck: "Turn monitor off and on 3 times — screen should wake cleanly without buzzing whine.",
        expertSpecs: "Input: 100–240VAC or 19V DC brick • Draw: ~18W–24W typical",
      },
      {
        id: "ports",
        shortLabel: "HDMI + DisplayPort + Power",
        calloutOffset: [-0.45, -0.35, -0.1],
        calloutExplode: [0, 0.05, -0.45],
        accent: "#FF2D95",
        levelLabels: {
          beginner: "HDMI + DP — Plug laptop for big charts",
          intermediate: "Ports: HDMI + DisplayPort + Power",
          expert: "HDMI 1.4/2.0 + DisplayPort 1.2 + DC",
        },
        levelTitles: {
          beginner: "Back Ports: HDMI + DisplayPort (Plug Laptop In For Big Charts!)",
          intermediate: "I/O Ports: HDMI + DisplayPort + Power Input",
          expert: "Digital Video Inputs (HDMI / DP) + Barrel Power Jack",
        },
        categoryBadge: "Plug Laptop → Big Screen",
        beginner:
          "Plug one HDMI cable from your laptop into this monitor for instant dual-screen trading charts + notes!",
        intermediate: "HDMI + DisplayPort handles both laptops and PC towers cleanly without dongles.",
        expert: "TMDS HDMI + differential DisplayPort receptacles w/ ESD protection diodes.",
        whatItIs: "HDMI, DisplayPort, and DC Power input sockets along the rear shelf.",
        whatBreaks: "Broken pins inside cheap cables or heavy cords straining vertical ports.",
        howToCheck: "Connect HDMI cable and verify stable signal with zero flicker when nudged lightly.",
        expertSpecs: "Inputs: HDMI 1.4/2.0 + DP 1.2 • Power: 19V DC Barrel / IEC C13",
      },
      {
        id: "stand",
        shortLabel: "Stand + VESA Mount",
        calloutOffset: [0.55, -0.65, -0.2],
        calloutExplode: [0, -0.15, -0.85],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Stand & Mount — Holds screen at eye level",
          intermediate: "Tilt Stand + 100×100mm VESA Mount",
          expert: "Quick-Release Neck + VESA 100×100 M4",
        },
        levelTitles: {
          beginner: "Stand + VESA Mount (Holds Screen Steady)",
          intermediate: "Adjustable Stand + Standard 100×100mm VESA Pattern",
          expert: "Quick-Release Desk Stand + 4-Bolt VESA 100×100 Mount",
        },
        categoryBadge: "VESA 100×100mm",
        beginner:
          "Supports the monitor comfortably at eye level; 4 square screw holes on the back fit dual-screen desk arms later.",
        intermediate: "Detachable stand base plus standard 100×100mm VESA mounting pattern.",
        expert: "Reinforced steel VESA 100×100mm 4× M4 bolt pattern + weighted tilt stand.",
        whatItIs: "Ergonomic stand neck/base plus universal 4-bolt VESA mount holes.",
        whatBreaks: "Ultra-cheap monitors without VESA holes lock you out of desk monitor arms.",
        howToCheck: "Inspect the rear center for 4 neat square VESA screw holes.",
        expertSpecs: "Mount: VESA FDMI MIS-D 100×100mm (4× M4) • Tilt: -5° to +20°",
      },
      {
        id: "backcover",
        shortLabel: "Rear Cover",
        calloutOffset: [0, 0.35, -0.25],
        calloutExplode: [0, 0.35, -1.25],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Back Cover — Shields boards & vents heat",
          intermediate: "Rear Housing + Cooling Slots",
          expert: "ABS Rear Shell + Convection Grille",
        },
        levelTitles: {
          beginner: "Back Cover (Shields Electronics & Lets Heat Escape)",
          intermediate: "Rear Enclosure + Top Passive Heat Vents",
          expert: "Snap-Fit Rear Housing w/ Convection Exhaust Grille",
        },
        categoryBadge: "Outer Armor",
        beginner: "Protects internal power circuits while top vents let warm air drift out silently.",
        intermediate: "Fanless passive cooling relies on clear top and bottom air slots.",
        expert: "Flame-retardant ABS rear shell with VESA cutout, snap tabs, and convection vents.",
        whatItIs: "Outer rear plastic cover + passive cooling slots.",
        whatBreaks: "Dust or stickers blocking top vents trap heat around power capacitors.",
        howToCheck: "Check for cracks around the VESA bay and make sure top vents are clear.",
        expertSpecs: "Material: Flame-retardant ABS • Cooling: Fanless passive convection",
      },
    ],
  },

  headphones: {
    id: "headphones",
    route: "/3d-headphones",
    name: "Wireless Gaming / Work Headphones",
    navLabel: "Headphones",
    subtitle: "Headband Cushion → Ear Cups → 40mm Drivers → Boom Mic → Battery → Bluetooth PCB → USB-C",
    badge: "40mm Drivers • Calls & Wireless",
    surfaceLabels: {
      beginner: "Headphones — Comfortable wireless audio with clear detachable call mic.",
      intermediate: "Headphones — Wireless + Mic",
      expert: "Headphones — 40mm Neodymium Drivers • BT 5.2 + USB-C • Boom Mic",
    },
    parts: [
      {
        id: "headband",
        shortLabel: "Headband + Cushion",
        calloutOffset: [0, 0.92, 0],
        calloutExplode: [0, 1.25, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Headband — Soft arch for long comfort",
          intermediate: "Spring-Steel Headband + Cushion",
          expert: "Spring-Steel Slider Band + Memory Foam",
        },
        levelTitles: {
          beginner: "Headband & Soft Top Cushion",
          intermediate: "Adjustable Steel/Flex Headband + Foam Cushion",
          expert: "Spring-Steel Suspension Arch + Memory Foam Pad",
        },
        categoryBadge: "Comfort Frame",
        beginner:
          "Spreads weight gently across your head and hides the thin wire connecting left and right ears.",
        intermediate: "Spring-steel slider band sets comfortable clamping force and routes L/R wiring.",
        expert: "Stainless spring-steel arch + notched detents shielding the inter-cup audio harness.",
        whatItIs: "Flexible overhead arch, size sliders, and soft memory-foam top pad.",
        whatBreaks: "Cheap plastic headbands snap above the yokes; fake leather peels after years.",
        howToCheck: "Flex gently — look for metal slider bands instead of thin brittle plastic.",
        expertSpecs: "Core: Stainless spring steel • Harness: 3-conductor shielded inter-cup wire",
      },
      {
        id: "earcups",
        shortLabel: "Ear Cups (Left & Right)",
        calloutOffset: [-0.95, 0.25, 0.15],
        calloutExplode: [-0.3, 0.55, 0],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Ear Cups — Cushion pillows seal out noise",
          intermediate: "Over-Ear Cups + Memory Foam Pads",
          expert: "Closed-Back Acoustic Cups + Foam Seal",
        },
        levelTitles: {
          beginner: "Left & Right Over-Ear Cups (Blocks Room Noise)",
          intermediate: "Over-Ear Acoustic Cups + Replaceable Ear Cushions",
          expert: "Closed-Back Polymer Shells + Acoustic Memory-Foam Pads",
        },
        categoryBadge: "Passive Noise Seal",
        beginner:
          "Pillow rings fit around your ears instead of pinching them, keeping voices clear and room noise quiet.",
        intermediate: "Closed-back cups seal passively so you don't have to crank painful volume.",
        expert: "Tuned polymer closed chambers with replaceable wrap-lip memory-foam earpads.",
        whatItIs: "Left & right closed earcups with replaceable soft foam pads.",
        whatBreaks: "Earpads flatten or peel over time — replaceable wrap pads save the whole headset!",
        howToCheck: "Check cushion bounce and verify earpads slip off cleanly for easy replacement.",
        expertSpecs: "Acoustics: Closed-back circumaural • Isolation: Passive foam seal",
      },
      {
        id: "drivers",
        shortLabel: "40mm Speaker Drivers",
        calloutOffset: [0.92, 0.15, 0],
        calloutExplode: [0.35, 0.1, 0],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "40mm Drivers — Full rich voice & music",
          intermediate: "40mm Neodymium Speaker Drivers",
          expert: "40mm 32Ω Dynamic Drivers • 20Hz–20kHz",
        },
        levelTitles: {
          beginner: "40mm Speaker Drivers (Why Size Matters)",
          intermediate: "40mm Dynamic Acoustic Drivers (20Hz–20kHz)",
          expert: "32Ω 40mm Neodymium Magnet Dynamic Drivers",
        },
        categoryBadge: "40mm Crisp Sound",
        beginner:
          "40mm mini speakers inside each cup sound full and clear on calls without straining like tiny earbuds.",
        intermediate: "Neodymium magnets move light diaphragms swiftly for natural speech and deep lows.",
        expert: "Matched 40mm dynamic transducers (32Ω, 20Hz–20kHz) within ±1.5dB L/R tolerance.",
        whatItIs: "Left & right 40mm dynamic speaker drivers powering all sound.",
        whatBreaks: "Heavy drops rattle diaphragms or break one channel's thin headband wire.",
        howToCheck: "Run a Left/Right audio balance test — both sides must match volume with zero rattle.",
        traditionalVsModern: "10mm earbuds sound thin at distance; 40mm over-ear drivers keep voices rich.",
        expertSpecs: "Diameter: 40mm • Impedance: 32Ω • Freq: 20Hz–20kHz",
      },
      {
        id: "mic",
        shortLabel: "Detachable Boom Mic",
        calloutOffset: [-0.88, -0.22, 0.65],
        calloutExplode: [-0.25, -0.15, 0.45],
        accent: "#FF2D95",
        levelLabels: {
          beginner: "Boom Mic — Clear calls near your mouth",
          intermediate: "Detachable Noise-Canceling Boom Mic",
          expert: "Unidirectional Electret Boom • 3.5mm TRS",
        },
        levelTitles: {
          beginner: "Detachable Boom Mic (Why Mic Matters For Calls)",
          intermediate: "Flexible Boom Microphone w/ Foam Pop Filter",
          expert: "Unidirectional Electret Condenser Boom Mic",
        },
        categoryBadge: "Calls & Meetings",
        beginner:
          "Sitting right near your mouth keeps voice calls crisp while blocking keyboard noise — unplug it when listening!",
        intermediate: "Cardioid pickup focuses on your speech while rejecting background clatter.",
        expert: "Electret condenser capsule in bendable boom w/ 3.5mm TRS jack & windscreen.",
        whatItIs: "Unpluggable flexible microphone arm with foam windscreen.",
        whatBreaks: "Loose 3.5mm mic sockets crackle when nudged, or cheap goosenecks snap inside.",
        howToCheck: "Record a 5-second voice clip while nudging the mic plug gently — check for static.",
        expertSpecs: "Pattern: Unidirectional cardioid • Capsule: Electret condenser • Pop: Foam sleeve",
      },
      {
        id: "battery",
        shortLabel: "Wireless Battery",
        calloutOffset: [0.88, -0.15, -0.2],
        calloutExplode: [0.74, -0.45, 0],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Battery — Gives 20–40 hours wireless",
          intermediate: "Internal Li-Po Battery (30+ Hr)",
          expert: "3.7V 800mAh Li-Po Pouch + NTC Cutoff",
        },
        levelTitles: {
          beginner: "Headphone Battery (Battery Health & Runtime)",
          intermediate: "3.7V Rechargeable Battery Cell",
          expert: "Protected 3.7V Lithium-Polymer Battery Pack",
        },
        categoryBadge: "Battery Health",
        beginner:
          "Powers 20–40 hours of wireless calls & music. Keep headphones out of hot cars so battery health lasts!",
        intermediate: "Protected 3.7V Li-Po cell prevents overcharging while keeping earcups balanced.",
        expert: "Single-cell 3.7V Li-Po pouch wired to PMIC charger IC + NTC thermal cutoff.",
        whatItIs: "Internal rechargeable Li-Po battery powering wireless Bluetooth & amp.",
        whatBreaks: "Aged cells drop from 30 hours to 2 hours or refuse to power on unplugged.",
        howToCheck: "Verify battery percentage holds steadily during a 15-minute call test.",
        expertSpecs: "Cell: 3.7V 800mAh Li-Po • Protection: PCM + NTC thermistor",
      },
      {
        id: "pcb",
        shortLabel: "Bluetooth PCB + Buttons",
        calloutOffset: [-0.85, -0.45, -0.2],
        calloutExplode: [-0.74, -0.75, 0],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Bluetooth PCB — Volume, Mute & wireless",
          intermediate: "Bluetooth Chip PCB + Cup Controls",
          expert: "BT 5.2 SoC + Amp PCB • Vol/Mute/Power",
        },
        levelTitles: {
          beginner: "Bluetooth Brain Chip + Volume / Mute / Power Buttons",
          intermediate: "Main PCB w/ Bluetooth Chip & Tactile Controls",
          expert: "Dual-Mode Wireless SoC + Amp PCB + Control Cluster",
        },
        categoryBadge: "Bluetooth vs Wired",
        beginner:
          "Bluetooth frees you from cords around the room, while physical Volume & Mute buttons on the cup mute you instantly.",
        intermediate: "Bluetooth 5.2 pairs cleanly with phones & laptops; physical buttons give fast mute.",
        expert: "Bluetooth 5.2 SoC + integrated DAC/headphone amp, rotary volume pot, and mic mute.",
        whatItIs: "Wireless Bluetooth audio chip, amplifier PCB, and cup Volume/Mute/Power buttons.",
        whatBreaks: "Dusty scratchy volume wheels cause one ear to cut out until nudged.",
        howToCheck: "Roll Volume smoothly up/down and click Mute — confirm zero static crackle.",
        traditionalVsModern: "Wired sets have zero battery worry; Bluetooth 5.2 gives freedom plus low latency.",
        expertSpecs: "Wireless: Bluetooth 5.2 (AAC/SBC) • Controls: Tactile Power/Mute + Vol wheel",
      },
      {
        id: "usbc",
        shortLabel: "USB-C Charging Port",
        calloutOffset: [0.55, -0.58, 0.25],
        calloutExplode: [-0.74, -1.15, 0.08],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "USB-C Port — Fast charge w/ phone cord",
          intermediate: "USB-C Charging & Audio Port",
          expert: "24-Pin USB-C Receptacle • 5V OVP",
        },
        levelTitles: {
          beginner: "USB-C Charging Port (Same Cable As Phone/Laptop)",
          intermediate: "Reversible USB-C Charging & Firmware Port",
          expert: "USB Type-C Receptacle + Over-Voltage Protection IC",
        },
        categoryBadge: "Universal USB-C",
        beginner:
          "Plugs in either way using the same USB-C cord as modern laptops and Android phones!",
        intermediate: "Provides reversible 5V fast charging plus optional wired USB audio fallback.",
        expert: "SMT USB-C jack w/ CC pull-down resistors and over-voltage charger protection.",
        whatItIs: "Reversible USB-C power charging jack on the left earcup bottom.",
        whatBreaks: "Old Micro-USB ports bent easily; USB-C stays tough unless yanked at sharp angles.",
        howToCheck: "Plug a standard USB-C cord — it should click cleanly and light the charge indicator.",
        traditionalVsModern: "Old headphones used fragile one-way Micro-USB; modern ones use reversible USB-C.",
        expertSpecs: "Connector: USB Type-C 24-pin SMT • Charging: 5V 1A fast top-up",
      },
    ],
  },

  speakers: {
    id: "speakers",
    route: "/3d-speakers",
    name: "Exploded Stereo Desktop Speakers",
    navLabel: "Speakers",
    subtitle: "Front Mesh → Drivers (Tweeter + Woofer) → Crossover → Amp Chip → Controls → Cable/BT → Enclosure + Ports",
    badge: "Tweeter Highs • Woofer Bass • Placement",
    surfaceLabels: {
      beginner: "Speakers — Crisp stereo voices and rich bass without headphone fatigue.",
      intermediate: "Speakers — Stereo Sound (Tweeter + Woofer)",
      expert: "Speakers — 2-Way Tweeter/Woofer + Class-D Amp • BT 5.0 + AUX + USB-C",
    },
    parts: [
      {
        id: "grille",
        shortLabel: "Front Grille / Mesh",
        calloutOffset: [0, 0.35, 0.45],
        calloutExplode: [0, 0.35, 1.35],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Front Mesh — Protects cones while letting sound pass",
          intermediate: "Acoustic Front Grille / Mesh",
          expert: "Perforated Acoustic Steel/Cloth Grille",
        },
        levelTitles: {
          beginner: "Front Grille / Mesh (Protects Fragile Speaker Cones)",
          intermediate: "Perforated Acoustic Front Grille / Dust Mesh",
          expert: "Acoustically Transparent Perforated Mesh Frame",
        },
        categoryBadge: "Front Armor",
        beginner:
          "Keeps curious fingers, pens, and dust away from the delicate moving paper/poly speaker cones without muffling sound.",
        intermediate: "Snap-on perforated steel or woven fabric grille prevents accidental cone punctures.",
        expert: "High-open-area (>65%) stamped steel / weave grille mounted on rubber grommet pegs.",
        whatItIs: "Removable protective front mesh covering the tweeter and woofer.",
        whatBreaks: "Dented metal grilles rub against the moving woofer cone causing ugly buzzing.",
        howToCheck: "Inspect front mesh for dents pushed inward toward the speaker cone.",
        expertSpecs: "Open area: >65% acoustic transparency • Mount: 4× elastomer friction pegs",
      },
      {
        id: "drivers",
        shortLabel: "Tweeter + Woofer Drivers",
        calloutOffset: [-0.65, 0.42, 0.2],
        calloutExplode: [-0.25, 0.35, 0.9],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Tweeter + Woofer — High voices & deep bass",
          intermediate: "2-Way Drivers: Tweeter (Highs) + Woofer (Bass)",
          expert: "Dome Tweeter + 3\" Woofer • 60Hz–20kHz",
        },
        levelTitles: {
          beginner: "Speaker Drivers (Tweeter = Highs, Woofer = Deep Bass)",
          intermediate: "2-Way Transducers: Silk Dome Tweeter + Woofer Cone",
          expert: "19mm Dome Tweeter + 3.2\" Ferrite Woofer w/ Copper Voice Coil",
        },
        categoryBadge: "Tweeter = Highs • Woofer = Bass",
        beginner:
          "Two specialized cones work together! The tiny top Tweeter makes voices and crisp cymbals crystal clear, while the larger bottom Woofer pushes warm bass.",
        intermediate:
          "Separating high treble (tweeter) and low bass (woofer) prevents muddy sound compared to single-cone cheap PC speakers.",
        expert:
          "Silk-dome high-frequency tweeter paired with long-throw polypropylene woofer cone and copper voice coil.",
        whatItIs: "Upper high-frequency Tweeter dome + lower bass/midrange Woofer cone.",
        whatBreaks: "Cracked foam surrounds after years, or fried voice coils from extreme distortion.",
        howToCheck: "Play clear speech + a bass track at 75% volume — highs must sparkle with zero buzz.",
        traditionalVsModern: "Cheap 1-cone plastic speakers sound tinny; 2-way tweeter + woofer setups sound studio clean.",
        expertSpecs: "Tweeter: 19mm dome • Woofer: 3.2\" 4Ω • Bandwidth: 65Hz–20kHz",
      },
      {
        id: "crossover",
        shortLabel: "Crossover / PCB",
        calloutOffset: [0.68, 0.15, 0.05],
        calloutExplode: [0.3, 0.25, 0.45],
        accent: "#00FF88",
        levelLabels: {
          beginner: "Crossover Board — Splits highs & bass cleanly",
          intermediate: "Crossover Filter PCB (Splits Frequencies)",
          expert: "2-Way L/C Crossover PCB • ~2.8kHz Split",
        },
        levelTitles: {
          beginner: "Crossover Board (Sends Highs To Tweeter & Bass To Woofer)",
          intermediate: "Passive/Active 2-Way Crossover Filter PCB",
          expert: "Second-Order Crossover Filter Network + Signal Routing PCB",
        },
        categoryBadge: "Frequency Splitter",
        beginner:
          "Acts like a traffic cop! Sends high notes to the tiny Tweeter (which handles them cleanly) and heavy bass to the Woofer so neither speaker overloads.",
        intermediate: "Capacitors and inductor coils divide treble and bass frequencies at ~2.8kHz.",
        expert: "LC filter network protecting the dome tweeter from low-frequency excursion.",
        whatItIs: "Circuit board holding capacitors & coils that split high and low sound waves.",
        whatBreaks: "Dried electrolytic crossover caps drift in value, making highs sound dull.",
        howToCheck: "Verify vocals and treble chime cleanly — muffled sound points to a dead tweeter/crossover.",
        expertSpecs: "Crossover point: ~2.8kHz • Components: Film caps + air-core inductors",
      },
      {
        id: "amp",
        shortLabel: "Amplifier Chip",
        calloutOffset: [-0.72, -0.05, 0],
        calloutExplode: [-0.35, 0.05, 0.05],
        accent: "#FF2D95",
        levelLabels: {
          beginner: "Amplifier Chip — Boosts quiet signal loud",
          intermediate: "Class-D Stereo Amplifier Chip + Heatsink",
          expert: "Class-D Stereo Amp IC • 2× 15W RMS",
        },
        levelTitles: {
          beginner: "Amplifier Chip (Turns Tiny Audio Signal Into Room Sound)",
          intermediate: "Efficient Class-D Stereo Power Amplifier IC",
          expert: "Bridge-Tied Load (BTL) Class-D Amp IC + Aluminum Heatsink",
        },
        categoryBadge: "Power Amplifier",
        beginner:
          "Your laptop's headphone signal is way too tiny to shake air! This amplifier chip multiplies that weak signal cleanly into room-filling stereo sound.",
        intermediate: "Modern Class-D amplifier runs >90% efficient so active speakers stay cool without giant fans.",
        expert: "Dual-channel BTL Class-D amplifier IC (2× 15W RMS, <0.1% THD) bonded to thermal spreader.",
        whatItIs: "High-efficiency stereo power amplifier IC driving both speaker cabinets.",
        whatBreaks: "Overheating from blocked back air or cheap noisy power bricks causing background hiss.",
        howToCheck: "Turn speakers ON with no music playing — put ear close: good amps stay whisper silent.",
        traditionalVsModern: "Old Class-AB amps ran scorching hot with big iron transformers; modern Class-D stays tiny & cool.",
        expertSpecs: "Topology: Class-D BTL • Output: 2× 15W RMS @ 4Ω • Efficiency: >90%",
      },
      {
        id: "controls",
        shortLabel: "Power + Volume Knob",
        calloutOffset: [0.65, -0.45, 0.3],
        calloutExplode: [0.45, -0.35, 0.5],
        accent: "#D4AF37",
        levelLabels: {
          beginner: "Power & Volume Knob — Instant sound control",
          intermediate: "Power Switch + Rotary Volume Dial / LED",
          expert: "Dual-Gang Potentiometer / Rotary Encoder + Mute",
        },
        levelTitles: {
          beginner: "Power Button & Tactile Volume Knob",
          intermediate: "Master Rotary Volume Dial + Power/Mode Buttons",
          expert: "Logarithmic Stereo Volume Potentiometer + Mode Switch",
        },
        categoryBadge: "Hands-On Control",
        beginner:
          "Right on the front corner so you can turn down loud alerts or mute a video in half a second without hunting in Windows.",
        intermediate: "Front rotary dial controls gain cleanly with LED indicator for AUX vs Bluetooth mode.",
        expert: "Audio-taper stereo potentiometer / digital rotary encoder driving Class-D volume gain.",
        whatItIs: "Front Power/Mode buttons, status LED, and smooth Volume dial.",
        whatBreaks: "Dusty analog volume pots make loud static crackles as you turn them.",
        howToCheck: "Twist the volume knob slowly from 0% to 80% while music plays — zero crackle allowed.",
        expertSpecs: "Control: Log taper volume + Input toggle • LED: Cyan (AUX) / Blue-Purple (BT)",
      },
      {
        id: "wireless",
        shortLabel: "Bluetooth + Cable / Battery",
        calloutOffset: [-0.62, -0.42, -0.15],
        calloutExplode: [-0.25, -0.3, -0.4],
        accent: "#B78AFF",
        levelLabels: {
          beginner: "Bluetooth & AUX — Wired zero-lag or wireless",
          intermediate: "Bluetooth Chip + Battery / Braided Speaker Wire",
          expert: "BT 5.0 SoC + Battery / Inter-Cabinet Speaker Lead",
        },
        levelTitles: {
          beginner: "Cable / Bluetooth Chip + Battery (Bluetooth vs AUX)",
          intermediate: "Wireless Bluetooth Receiver + Inter-Speaker Cable",
          expert: "BT 5.0 Audio Module + Optional Li-Ion Pack & Copper Link Cable",
        },
        categoryBadge: "Bluetooth vs AUX",
        beginner:
          "Plug in the AUX cable for zero audio delay on videos/trading alerts with zero battery needed, or flip to Bluetooth to play music straight from your phone!",
        intermediate: "Dedicated inter-cabinet cable powers the passive left speaker, while Bluetooth 5.0 handles phone streaming.",
        expert: "Bluetooth 5.0 SoC sharing ADC input with hardwired 3.5mm AUX and 2-core speaker interconnect.",
        whatItIs: "Bluetooth wireless chip, optional rechargeable battery, and L↔R copper cable.",
        whatBreaks: "Frayed speaker cords cut out the left channel when desk cables are tugged.",
        howToCheck: "Test both wired AUX (zero lip-sync lag) and Bluetooth phone pairing.",
        traditionalVsModern: "AUX cables never compress sound or lag; Bluetooth 5.0 adds instant cord-free convenience.",
        expertSpecs: "Links: Hardwired L/R Cu wire + 3.5mm AUX + Bluetooth 5.0",
      },
      {
        id: "enclosure",
        shortLabel: "Box Enclosure + Ports",
        calloutOffset: [0, 0.05, -0.35],
        calloutExplode: [0, 0.05, -1.15],
        accent: "#00F0FF",
        levelLabels: {
          beginner: "Speaker Box + Ports — Placement boosts sound",
          intermediate: "Acoustic Enclosure + Rear Ports (AUX/USB-C/Power)",
          expert: "Bass-Reflex MDF/ABS Enclosure • AUX, USB-C, DC",
        },
        levelTitles: {
          beginner: "Back Acoustic Box & Ports (Why Desk Placement Matters!)",
          intermediate: "Bass-Reflex Cabinet + AUX, USB-C & Power Ports",
          expert: "Tuned Ported Enclosure + Rear I/O Panel (AUX, USB-C, DC In)",
        },
        categoryBadge: "Placement Matters • AUX + USB-C",
        beginner:
          "The solid box boosts bass like an acoustic guitar! Place Left & Right speakers symmetrically flanking your monitor, angled slightly toward your ears (avoid shoving rear bass ports flat against the wall).",
        intermediate: "Rigid cabinet stops buzzing while rear AUX, USB-C, and DC Power keep desk cords tidy behind the screen.",
        expert: "Braced bass-reflex acoustic enclosure tuned at ~75Hz w/ rear 3.5mm TRS AUX, USB-C DAC/power, and DC barrel jack.",
        whatItIs: "Rigid acoustic resonance cabinet + rear bass port + AUX / USB-C / Power sockets.",
        whatBreaks: "Thin hollow plastic boxes rattle at moderate volume; shoving rear ports flush against walls booms unnaturally.",
        howToCheck: "Tap cabinet sides (solid thud > hollow plastic rattle) and keep 3–6 inches clear behind the rear bass port.",
        expertSpecs: "Tuning: Bass-reflex rear port • I/O: 3.5mm AUX + USB-C Audio/Power + DC In",
      },
    ],
  },
};

export const DEVICE_ORDER: Device3DId[] = [
  "laptop",
  "cpu",
  "keyboard",
  "mouse",
  "monitor",
  "headphones",
  "speakers",
];
