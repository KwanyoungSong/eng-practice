import { useServices } from "../services/context";
import { useLoad } from "./useLoad";

export function useLesson(id: string) {
  const s = useServices();
  return useLoad(() => s.content.getLesson(id), [s, id]).data;
}
