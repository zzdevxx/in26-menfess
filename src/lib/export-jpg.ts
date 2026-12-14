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
}

export function resolveMessageFontSize(length: number): number {
  if (length <= 75) return 52;
  if (length <= 150) return 42;
  if (length <= 240) return 35;
  if (length <= 340) return 29;
  return 25;
}

export function resolveSenderLine(input: JpgCardInput): string | null {
  const anon = input.anonymousLabel || "Anonymous";
  const mode =
    input.senderMode ?? (input.isAnonymous ? "anonymous" : "sender");

  if (mode === "hidden") return null;
  if (mode === "anonymous") return `From: ${anon}`;
  return `From: ${input.senderName}`;
}

export function buildMenfessCardElement(input: JpgCardInput): React.ReactElement {
  const senderLine = resolveSenderLine(input);
  const msgFontSize = resolveMessageFontSize(input.message.length);
  const drawBadge = input.drawNumber
    ? `MENFESS #${String(input.drawNumber).padStart(3, "0")}`
    : "STARRY NIGHT EDITION";

  const stars = [
    { left: 95, top: 85, size: 7, color: "#F5F1AD" },
    { left: 220, top: 580, size: 5, color: "#D6E5E5" },
    { left: 380, top: 150, size: 6, color: "#F5F1AD" },
    { left: 540, top: 610, size: 5, color: "#D6E5E5" },
    { left: 1860, top: 130, size: 7, color: "#F5F1AD" },
    { left: 2040, top: 570, size: 6, color: "#D6E5E5" },
    { left: 2230, top: 170, size: 8, color: "#F5F1AD" },
    { left: 2280, top: 540, size: 5, color: "#F5F1AD" },
  ];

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
        padding: "54px 120px",
        position: "relative",
        backgroundImage:
          "linear-gradient(150deg, #111834 0%, #24305D 50%, #151e42 100%)",
        color: "#D6E5E5",
        fontFamily: "Plus Jakarta Sans",
      },
    },
    // Border frame
    React.createElement("div", {
      style: {
        position: "absolute",
        left: "28px",
        top: "28px",
        width: "2344px",
        height: "664px",
        borderRadius: "34px",
        border: "2px solid rgba(216, 206, 115, 0.38)",
        display: "flex",
      },
    }),
    // Star dots
    ...stars.map((s, idx) =>
      React.createElement("div", {
        key: `star-${idx}`,
        style: {
          position: "absolute",
          left: `${s.left}px`,
          top: `${s.top}px`,
          width: `${s.size}px`,
          height: `${s.size}px`,
          borderRadius: "9999px",
          backgroundColor: s.color,
          opacity: 0.85,
          display: "flex",
        },
      })
    ),
    // Top bar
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
        React.createElement("div", {
          style: {
            width: "56px",
            height: "2px",
            backgroundColor: "#D8CE73",
            display: "flex",
          },
        }),
        React.createElement(
          "div",
          {
            style: {
              fontFamily: "Cinzel",
              fontWeight: 700,
              fontSize: "26px",
              letterSpacing: "0.24em",
              color: "#D8CE73",
            },
          },
          input.eventName
        ),
        React.createElement("div", {
          style: {
            width: "56px",
            height: "2px",
            backgroundColor: "#D8CE73",
            display: "flex",
          },
        })
      ),
      React.createElement(
        "div",
        {
          style: {
            borderRadius: "10px",
            border: "1.5px solid rgba(216, 206, 115, 0.55)",
            backgroundColor: "rgba(19, 26, 54, 0.78)",
            padding: "10px 28px",
            fontFamily: "Cinzel",
            fontWeight: 700,
            fontSize: "22px",
            letterSpacing: "0.18em",
            color: "#F5F1AD",
            display: "flex",
          },
        },
        drawBadge
      )
    ),
    // Center message body
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          textAlign: "left",
          boxSizing: "border-box",
          padding: "0 70px",
          width: "100%",
        },
      },
      React.createElement("div", {
        style: {
          width: "64px",
          height: "3px",
          backgroundColor: "#D8CE73",
          marginBottom: "26px",
          display: "flex",
        },
      }),
      React.createElement(
        "div",
        {
          style: {
            fontFamily: "Cinzel",
            fontWeight: 600,
            fontSize: "21px",
            letterSpacing: "0.32em",
            color: "#7084D9",
          },
        },
        "A MESSAGE FOR YOU"
      ),
      React.createElement(
        "div",
        {
          style: {
            marginTop: "14px",
            fontFamily: "Cinzel",
            fontWeight: 700,
            fontSize: "44px",
            color: "#F5F1AD",
          },
        },
        `To: ${input.recipientName}`
      ),
      React.createElement(
        "div",
        {
          style: {
            marginTop: "26px",
            fontSize: `${msgFontSize}px`,
            fontWeight: 600,
            lineHeight: 1.36,
            color: "#D6E5E5",
            maxWidth: "1700px",
            textAlign: "left",
          },
        },
        `"${input.message}"`
      )
    ),
    // Ghost draw number
    ...(input.drawNumber
      ? [
          React.createElement(
            "div",
            {
              key: "ghost-draw-number",
              style: {
                position: "absolute",
                right: "70px",
                bottom: "96px",
                fontFamily: "Cinzel",
                fontWeight: 700,
                fontSize: "320px",
                lineHeight: 1,
                color: "rgba(245, 241, 173, 0.05)",
                display: "flex",
              },
            },
            String(input.drawNumber).padStart(3, "0")
          ),
        ]
      : []),
    // Bottom bar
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
            fontSize: "20px",
            letterSpacing: "0.16em",
            color: "rgba(214, 229, 229, 0.68)",
          },
        },
        "MENFESS • UKK UNNES 2026"
      ),
      senderLine
        ? React.createElement(
            "div",
            {
              style: {
                fontFamily: "Cinzel",
                fontWeight: 700,
                fontSize: "28px",
                color: "#F5F1AD",
              },
            },
            senderLine
          )
        : React.createElement(
            "div",
            {
              style: {
                fontFamily: "Cinzel",
                fontWeight: 600,
                fontSize: "22px",
                letterSpacing: "0.2em",
                color: "#D8CE73",
              },
            },
            "STARRY NIGHT CELEBRATION"
          )
    )
  );

  return cardTree;
}
