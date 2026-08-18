"use client";

import { useTransition, type FormEvent } from "react";
import { toast } from "sonner";

export type ActionState = { error: string | null };
type ServerAction = (prevState: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Chama uma Server Action a partir de um <form onSubmit>, sem passar por
 * useActionState — evitamos o padrão "state + useEffect que fecha o modal"
 * porque o lint (react-hooks/set-state-in-effect) rejeita setState síncrono
 * dentro de efeito. Chamar setOpen(false) aqui dentro do callback da
 * transition (disparado por um evento de usuário, não por um efeito) não
 * tem esse problema.
 */
export function useServerAction(action: ServerAction, onSuccess: () => void) {
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action({ error: null }, formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        onSuccess();
      }
    });
  }

  return { pending, onSubmit };
}
