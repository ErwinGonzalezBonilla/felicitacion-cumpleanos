export type Greeting = {
  id: string;
  honoree_name: string;
  title: string;
  cover_message: string;
  letter: string;
  final_message: string;
  author_name: string;
  featured_photo_id: string | null;
  music_path: string | null;
  is_published: boolean;
  updated_at: string;
};

export type Photo = {
  id: string;
  greeting_id: string;
  storage_path: string;
  caption: string;
  position: number;
  created_at: string;
};

export type PhotoWithUrl = Photo & { url: string };

export const GREETING_COLUMNS =
  "id, honoree_name, title, cover_message, letter, final_message, author_name, featured_photo_id, music_path, is_published, updated_at";

export const PHOTO_COLUMNS = "id, greeting_id, storage_path, caption, position, created_at";
