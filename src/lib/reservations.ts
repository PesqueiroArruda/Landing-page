import { z } from "zod";
import { isReservableDate } from "@/lib/holidays";

// Valor real do sinal em produção: R$50 (5000 centavos). Pode ser sobrescrito
// via NEXT_PUBLIC_RESERVATION_DEPOSIT_CENTS (ex: em .env.local, para testar o
// checkout de verdade pagando um valor baixo em vez de R$50). Precisa ser
// NEXT_PUBLIC_ porque este valor também é exibido no formulário (client).
const parsedDepositOverride = Number(
  process.env.NEXT_PUBLIC_RESERVATION_DEPOSIT_CENTS
);
export const DEPOSIT_AMOUNT_CENTS =
  Number.isFinite(parsedDepositOverride) && parsedDepositOverride > 0
    ? parsedDepositOverride
    : 5000;
export const DEPOSIT_AMOUNT_BRL = DEPOSIT_AMOUNT_CENTS / 100;

// A casa abre das 8h às 17h (Contato.tsx), mas a reserva só pode começar até as 15h.
// Segundas ficam fechadas, exceto feriados (ver isReservableDate).
const OPENING_HOUR = 8;
const LAST_RESERVATION_HOUR = 15;

export const TIME_SLOTS = Array.from(
  { length: LAST_RESERVATION_HOUR - OPENING_HOUR + 1 },
  (_, i) => `${String(OPENING_HOUR + i).padStart(2, "0")}:00`
);

export const ENVIRONMENT_OPTIONS = [
  { value: "interno", label: "Ambiente Interno" },
  { value: "quiosque", label: "Ambiente Quiosque" },
  { value: "externo", label: "Ambiente Externo" },
] as const;

// Capacidade máxima de pessoas por dia em cada ambiente.
export const ENVIRONMENT_CAPACITY: Record<"interno" | "quiosque" | "externo", number> = {
  interno: 60,
  quiosque: 30,
  externo: 80,
};

export const reservationSchema = z.object({
  customerName: z.string().trim().min(3, "Informe seu nome completo").max(120),
  customerPhone: z
    .string()
    .trim()
    .regex(/^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/, "Informe um telefone válido com DDD"),
  reservationDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data inválida")
    .refine((v) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return new Date(`${v}T00:00:00`) >= today;
    }, "Escolha uma data a partir de hoje.")
    .refine(
      isReservableDate,
      "Fechamos às segundas-feiras, exceto feriados. Escolha outro dia."
    ),
  reservationTime: z.enum(TIME_SLOTS as [string, ...string[]], "Escolha um horário entre 8h e 15h"),
  partySize: z.coerce.number().int("Informe um número inteiro").min(1, "Mínimo de 1 pessoa").max(60, "Para grupos maiores, fale com a gente pelo WhatsApp"),
  environment: z.enum(["interno", "quiosque", "externo"], "Escolha o ambiente"),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type ReservationInput = z.infer<typeof reservationSchema>;
