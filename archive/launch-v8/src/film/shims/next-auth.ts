import { useFilmValue } from "../state";

// Signed in, without an email: the pages render as for an owner and start no requests.
const session = { data: { user: { name: "Owner" } }, status: "authenticated", update: () => undefined };
// The shop home shows nothing without an email; a scene asks for it with "session.email": true.
const mailed = { ...session, data: { user: { name: "Owner", email: "owner@example.net" } } };

export const useSession = () => (useFilmValue("session.email", false) ? mailed : session);
export const signIn = () => undefined;
export const signOut = () => undefined;
export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => children;
