export const validNickname = (value: unknown) => typeof value === "string" && /^[A-Za-z0-9_]{1,16}$/.test(value);
// Nobody has a face from outside here.
export const avatarPath: (nickname: string) => string | null = () => null;
