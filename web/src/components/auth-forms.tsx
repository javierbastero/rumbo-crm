"use client";

import {
  createOrgAction,
  inviteAction,
  newPasswordAction,
  resendInvitationAction,
  resetRequestAction,
  sendTestEmailAction,
  signInAction,
  signUpAction,
} from "@/lib/actions";
import { ActionForm, SelectField, Submit, TextField } from "./form";

export function SignInForm({ volver }: { volver: string }) {
  return (
    <ActionForm action={signInAction}>
      <input type="hidden" name="volver" value={volver} />
      <TextField name="email" label="Correo" type="email" autoComplete="email" required autoFocus />
      <TextField name="password" label="Contraseña" type="password" autoComplete="current-password" required />
      <Submit pendingText="Entrando…">Entrar</Submit>
    </ActionForm>
  );
}

export function SignUpForm() {
  return (
    <ActionForm action={signUpAction}>
      <TextField name="name" label="Tu nombre" autoComplete="name" required autoFocus />
      <TextField name="email" label="Correo de trabajo" type="email" autoComplete="email" required />
      <TextField
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="new-password"
        required
        hint="Mínimo 8 caracteres."
      />
      <Submit pendingText="Creando cuenta…">Crear cuenta</Submit>
    </ActionForm>
  );
}

export function ResetRequestForm() {
  return (
    <ActionForm
      action={resetRequestAction}
      resetOnDone
      okMessage="Si hay una cuenta con ese correo, te llegará un enlace para elegir una contraseña nueva. Revisa también el spam."
    >
      <TextField name="email" label="Correo" type="email" autoComplete="email" required autoFocus />
      <Submit pendingText="Enviando…">Enviarme un enlace</Submit>
    </ActionForm>
  );
}

export function NewPasswordForm() {
  return (
    <ActionForm action={newPasswordAction}>
      <TextField
        name="password"
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        required
        autoFocus
        hint="Mínimo 8 caracteres."
      />
      <Submit>Guardar contraseña</Submit>
    </ActionForm>
  );
}

export function CreateOrgForm() {
  return (
    <ActionForm action={createOrgAction}>
      <TextField name="name" label="Nombre de tu empresa" required autoFocus autoComplete="organization" />
      <Submit pendingText="Creando…">Crear empresa</Submit>
    </ActionForm>
  );
}

export function InviteForm() {
  return (
    <ActionForm action={inviteAction} resetOnDone className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <TextField name="email" label="Correo de la persona" type="email" required />
        </div>
        <SelectField
          name="role"
          label="Permisos"
          defaultValue="member"
          options={[
            ["member", "Comercial"],
            ["admin", "Administrador"],
          ]}
        />
        <Submit pendingText="Invitando…">Invitar</Submit>
      </div>
    </ActionForm>
  );
}

export function ResendInvitation({ email }: { email: string }) {
  return (
    <ActionForm action={resendInvitationAction} className="flex flex-col items-end gap-2">
      <input type="hidden" name="email" value={email} />
      <Submit variant="secondary" pendingText="Enviando…">
        Reenviar
      </Submit>
    </ActionForm>
  );
}

export function TestEmailButton() {
  return (
    <ActionForm action={sendTestEmailAction} className="space-y-2">
      <Submit variant="secondary" pendingText="Enviando…">
        Enviarme un correo de prueba
      </Submit>
    </ActionForm>
  );
}
