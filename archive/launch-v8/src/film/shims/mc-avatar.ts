import { asset } from "../core/asset";

export const validNickname = (value: unknown) => typeof value === "string" && /^[A-Za-z0-9_]{1,16}$/.test(value);
export const avatarPath = (nickname: string) => (validNickname(nickname) ? asset(`/heads/${nickname}`) : null);
