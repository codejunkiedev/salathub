/** Router state carried between the auth pages. */
export interface AuthLocationState {
  /** Console page to return to after signing in. */
  from?: string;
  /** Email typed on the previous auth page. */
  email?: string;
}
