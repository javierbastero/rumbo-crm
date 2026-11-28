// Capa de datos. Las pantallas y las acciones importan solo de aquí.
// Elige la capa una vez: Supabase si sus claves están en .env.local; si no,
// la capa local (archivo JSON, usuaria de demostración, sin inicio de sesión).
import * as local from "./backend/local";
import * as remote from "./backend/supabase";
import { usingSupabase } from "./supabase/server";

export * from "./rules";
export type { ActivityRow, ConvertResult, DealRow } from "./types";
export { usingSupabase };

// `typeof local`: el compilador comprueba que las dos capas ofrecen las mismas funciones.
const backend: typeof local = usingSupabase ? remote : local;

export const {
  // sesión y equipo
  getSession,
  getAuthState,
  signUp,
  signIn,
  signOut,
  requestPasswordReset,
  updatePassword,
  createOrg,
  listMembers,
  listInvitations,
  inviteMember,
  cancelInvitation,
  removeMember,
  loadDemoData,
  isEmpty,
  // registros
  getCurrentUser,
  listUsers,
  listLeads,
  getLead,
  createLead,
  updateLead,
  updateContact,
  updateAccount,
  updateDeal,
  deleteRecord,
  getConversionMatches,
  convertLead,
  listContacts,
  getContact,
  listAccounts,
  getAccount,
  listContactsOfAccount,
  listStages,
  listDeals,
  getDeal,
  createDeal,
  moveDeal,
  listStageChanges,
  recordExists,
  listActivities,
  createActivity,
  setActivityDone,
  listNotes,
  addNote,
  search,
} = backend;
