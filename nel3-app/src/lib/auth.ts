// Tipos de usuário expostos ao app
export interface AppUser {
  id: string;
  email: string | null;
  name?: string | null;
}

export interface AuthResult {
  ok: boolean;
  errorMessage?: string;
}

export interface RegisterResult extends AuthResult {
  emailVerificationRequired?: boolean;
}

const LOCAL_STORAGE_USER_KEY = 'auth_user';
const LOCAL_STORAGE_TOKEN_KEY = 'auth_token';
const LOCAL_STORAGE_USERS_DB_KEY = 'users_db';

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getUsersDb(): Array<{ id: string; email: string; password: string; name?: string | null }> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_USERS_DB_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    return [];
  }
}

function saveUsersDb(users: Array<{ id: string; email: string; password: string; name?: string | null }>): void {
  localStorage.setItem(LOCAL_STORAGE_USERS_DB_KEY, JSON.stringify(users));
}

function setSession(user: AppUser): void {
  localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, 'dev-token');
  localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
}

// Usuário padrão para desenvolvimento (conforme README)
const DEFAULT_USER_EMAIL = 'admin@admin';
const DEFAULT_USER_PASSWORD = '123123';
const DEFAULT_USER_NAME = 'Administrador';

// Garante que o usuário padrão exista no "banco" local
function ensureDefaultUser(): void {
  const users = getUsersDb();
  const exists = users.some(u => u.email === DEFAULT_USER_EMAIL);
  if (!exists) {
    users.push({ id: generateId(), email: DEFAULT_USER_EMAIL, password: DEFAULT_USER_PASSWORD, name: DEFAULT_USER_NAME });
    saveUsersDb(users);
  }
}

export async function registerWithEmail(email: string, password: string, name?: string): Promise<RegisterResult> {
  ensureDefaultUser();
  const users = getUsersDb();
  const already = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (already) {
    return { ok: false, errorMessage: 'E-mail já cadastrado' };
  }
  const newUser = { id: generateId(), email, password, name: name ?? null };
  users.push(newUser);
  saveUsersDb(users);
  return { ok: true, emailVerificationRequired: false };
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResult> {
  ensureDefaultUser();
  const users = getUsersDb();
  const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!found) {
    return { ok: false, errorMessage: 'Credenciais inválidas' };
  }
  const user: AppUser = { id: found.id, email: found.email, name: found.name ?? null };
  setSession(user);
  return { ok: true };
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
  localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
}

export async function getCurrentUser(): Promise<AppUser | null> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  } catch {
    return null;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  return !!localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
}

// Utilitário para autenticar via biometria sem senha (ambiente de desenvolvimento)
export function forceLogin(user?: Partial<AppUser>): void {
  ensureDefaultUser();
  const fallbackUser: AppUser = {
    id: generateId(),
    email: DEFAULT_USER_EMAIL,
    name: DEFAULT_USER_NAME
  };
  const finalUser: AppUser = {
    id: user?.id ?? fallbackUser.id,
    email: user?.email ?? fallbackUser.email,
    name: user?.name ?? fallbackUser.name
  };
  setSession(finalUser);
}
