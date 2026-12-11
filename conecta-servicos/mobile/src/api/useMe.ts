import { useEffect, useState } from "react";
import { aoMudarMe, getMe, type Me } from "./client";

// usuário logado; atualiza sozinho quando nome, telefone ou foto mudam
export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    getMe().then(setMe).catch(() => {});
    return aoMudarMe(setMe);
  }, []);
  return me;
}