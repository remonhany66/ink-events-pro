export interface ProjectDetails {
  brand: string;
  event_type: string;
  location: string;
  duration_seconds: string | number;
}

export interface Scene {
  scene_number: number;
  purpose: string;
  scene_description_ar: string;
  duration_seconds: number;
  ai_image_prompt: string;
  ai_video_motion_prompt: string;
}

export interface ProductionPlan {
  id?: string;        // Unique ID for saved projects
  createdAt?: number; // Timestamp for sorting
  project: ProjectDetails;
  script: string[];
  scenes: Scene[];
  music_prompt: string;
  editing_notes: string[];
}

export interface UserInput {
  eventType: string;
  location: string;
  mood: string;
  duration: '30' | '60';
}