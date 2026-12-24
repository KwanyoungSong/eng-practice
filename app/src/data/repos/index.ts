import { Db, ensureUser } from "../db";
import { SettingsRepo } from "./settings";
import { ProgressRepo, StudyRepo } from "./progress";
import { ConversationRepo } from "./conversation";
import { ReviewRepo } from "./review";

export interface Repos {
  userId: string;
  settings: SettingsRepo;
  progress: ProgressRepo;
  study: StudyRepo;
  conversations: ConversationRepo;
  reviews: ReviewRepo;
}

export function makeRepos(db: Db, userId: string): Repos {
  return {
    userId,
    settings: new SettingsRepo(db, userId),
    progress: new ProgressRepo(db, userId),
    study: new StudyRepo(db, userId),
    conversations: new ConversationRepo(db, userId),
    reviews: new ReviewRepo(db, userId),
  };
}

export async function openRepos(db: Db): Promise<Repos> {
  return makeRepos(db, await ensureUser(db));
}
