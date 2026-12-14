import React from "react";
import type { ExportSenderMode } from "@/types/database";

export interface JpgCardInput {
  eventName: string;
  drawNumber?: number | null;
  recipientName: string;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  senderMode?: ExportSenderMode;
  anonymousLabel?: string;
  logoSrc?: string;
}

export function resolveMessageFontSize(length: number): number {
  if (length <= 75) return 56;
  if (length <= 150) return 48;
  if (length <= 240) return 42;
  if (length <= 340) return 36;
  return 30;
}

export function resolveSenderLine(input: JpgCardInput): string | null {
  const anon = input.anonymousLabel || "Anonymous";
  const mode =
    input.senderMode ?? (input.isAnonymous ? "anonymous" : "sender");

  if (mode === "hidden") return null;
  if (mode === "anonymous") return `Dari: ${anon}`;
  return `Dari: ${input.senderName}`;
}

export function buildMenfessCardElement(input: JpgCardInput): React.ReactElement {
  const senderLine = resolveSenderLine(input);
  const msgFontSize = resolveMessageFontSize(input.message.length);
  const drawBadge = input.drawNumber
    ? `MENFESS #${String(input.drawNumber).padStart(3, "0")}`
    : "MENFESS";

  const cardTree = React.createElement(
    "div",
    {
      style: {
        width: "2400px",
        height: "720px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        padding: "56px 96px",
        backgroundColor: "#161d39",
        color: "#f6f1ad",
        fontFamily: "Plus Jakarta Sans",
      },
    },
    React.createElement("div", {
      style: {
        position: "absolute",
        left: "40px",
        top: "40px",
        width: "2320px",
        height: "640px",
        border: "2px solid rgba(246, 241, 173, 0.26)",
        display: "flex",
      },
    }),
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            gap: "18px",
          },
        },
        input.logoSrc
          ? React.createElement("img", {
              src: input.logoSrc,
              width: 58,
              height: 58,
              style: {
                width: "58px",
                height: "58px",
                borderRadius: "10px",
                backgroundColor: "#f6f1ad",
                objectFit: "contain",
                padding: "4px",
              },
            })
          : null,
        React.createElement(
          "div",
          {
            style: {
              display: "flex",
              fontFamily: "Cinzel",
              fontWeight: 700,
              fontSize: "24px",
              color: "#f6f1ad",
            },
          },
          input.eventName
        )
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Cinzel",
            fontWeight: 600,
            fontSize: "18px",
            letterSpacing: "0.08em",
            color: "#d8cf74",
          },
        },
        drawBadge
      )
    ),
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: "100%",
          padding: "0 120px",
          boxSizing: "border-box",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Cinzel",
            fontWeight: 600,
            fontSize: "24px",
            color: "#d8cf74",
          },
        },
        `UNTUK: ${input.recipientName}`
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            marginTop: "18px",
            fontSize: `${msgFontSize}px`,
            fontWeight: 400,
            lineHeight: 1.34,
            color: "#f6f1ad",
            maxWidth: "1900px",
            textAlign: "center",
          },
        },
        `"${input.message}"`
      )
    ),
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            fontSize: "22px",
            color: "#d6e6e6",
          },
        },
        senderLine ?? ""
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Cinzel",
            fontWeight: 600,
            fontSize: "18px",
            color: "#d8cf74",
          },
        },
        "UKK UNNES · NATAL 2026"
      )
    )
  );

  return cardTree;
}
