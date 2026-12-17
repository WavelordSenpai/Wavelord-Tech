export type Level = "beginner" | "intermediate" | "expert";

export type DeviceCategory = "pc" | "android" | "iphone" | "wifi" | "battery";

export type GuideDifficulty = "Easy" | "Moderate" | "Advanced";

export type Tool = "select" | "text" | "draw" | "eraser";

export type PCHealth = {
  cpu: string;
  ram: string;
  disk: string;
  battery: string;
  os: string;
};

export type GuideCommand = {
  label: string;
  command: string;
  shell?: string;
};

export type GuideItem = {
  id: string;
  stepNumber?: number;
  title: string;
  category: DeviceCategory;
  deviceLabel: string;
  difficulty: GuideDifficulty;
  timeEstimate: string;
  summary: string;
  symptoms: string[];
  quickFix: string;
  steps: {
    beginner: string[];
    intermediate: string[];
    expert: string[];
  };
  commands: GuideCommand[];
  stopWarning: string;
  preventTip: string;
  tags: string[];
};

export type RoomChecklistItem = {
  id: string;
  text: string;
  done: boolean;
  updatedBy?: string;
};

export type Room = {
  id: string;
  createdAt: number;
  updatedAt: number;
  members: string[];
  checklist: RoomChecklistItem[];
  notes: string;
};
