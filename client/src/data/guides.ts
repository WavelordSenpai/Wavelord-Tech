import type { DeviceCategory, GuideItem } from "../../../shared/types";
import { PC_GUIDES } from "./guidesPc";
import { MOBILE_GUIDES } from "./guidesMobile";
import { NETWORK_HARDWARE_GUIDES } from "./guidesNetworkHardware";

export { PC_GUIDES, MOBILE_GUIDES, NETWORK_HARDWARE_GUIDES };

export const ALL_GUIDES: GuideItem[] = [
  ...PC_GUIDES,
  ...MOBILE_GUIDES,
  ...NETWORK_HARDWARE_GUIDES,
];

export const DEVICE_CATEGORIES: {
  id: DeviceCategory | "all";
  label: string;
  shortLabel: string;
  subtitle: string;
  accent: string;
}[] = [
  {
    id: "all",
    label: "All Devices",
    shortLabel: "All",
    subtitle: "36 complete guides",
    accent: "#00F0FF",
  },
  {
    id: "pc",
    label: "Windows PC & Laptop",
    shortLabel: "PC",
    subtitle: "8-step health suite",
    accent: "#00F0FF",
  },
  {
    id: "android",
    label: "Android Phones",
    shortLabel: "Android",
    subtitle: "Speed, battery, apps",
    accent: "#00FF88",
  },
  {
    id: "iphone",
    label: "iPhone, iPad & Mac",
    shortLabel: "Apple",
    subtitle: "iOS, storage, audio",
    accent: "#7B2CFF",
  },
  {
    id: "wifi",
    label: "WiFi, Routers & Printers",
    shortLabel: "Network",
    subtitle: "DNS, drops, printing",
    accent: "#00F0FF",
  },
  {
    id: "battery",
    label: "Hardware, Power & Security",
    shortLabel: "Hardware",
    subtitle: "Heat, sound, malware",
    accent: "#FF2D95",
  },
];
