import React from "react";

export interface JpgCardInput {
  eventName: string;
  drawNumber?: number | null;
  recipientName: string;
  senderName: string;
  message: string;
  backgroundSrc?: string;
}

export function resolveMessageFontSize(length: number): number {
  if (length <= 75) return 56;
  if (length <= 150) return 48;
  if (length <= 240) return 42;
  if (length <= 340) return 36;
  return 30;
}

export function resolveSenderLine(input: JpgCardInput): string {
  return `Dari: ${input.senderName}`;
}

export function buildMenfessCardElement(input: JpgCardInput): React.ReactElement {
  const senderLine = resolveSenderLine(input);
  const msgFontSize = resolveMessageFontSize(input.message.length);

  return React.createElement(
    "div",
    {
      style: {
        width: "2400px",
        height: "720px",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0b1220",
        color: "#ffffff",
        fontFamily: "Plus Jakarta Sans",
        overflow: "hidden",
      },
    },
    input.backgroundSrc
      ? React.createElement("img", {
          src: input.backgroundSrc,
          width: 2400,
          height: 720,
          style: {
            position: "absolute",
            left: "0px",
            top: "0px",
            width: "2400px",
            height: "720px",
          },
        })
      : null,
    React.createElement("div", {
      style: {
        position: "absolute",
        left: "0px",
        top: "110px",
        width: "2400px",
        height: "500px",
        background: "rgba(4, 9, 18, 0.42)",
        display: "flex",
      },
    }),
    React.createElement(
      "div",
      {
        style: {
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: "100%",
          padding: "0 220px",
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
            fontSize: "26px",
            letterSpacing: "0.04em",
            color: "#f6f1ad",
          },
        },
        `UNTUK: ${input.recipientName}`
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            marginTop: "16px",
            fontSize: `${msgFontSize}px`,
            fontWeight: 400,
            lineHeight: 1.32,
            color: "#ffffff",
          },
        },
        `"${input.message}"`
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            marginTop: "18px",
            fontSize: "22px",
            color: "#d6e6e6",
          },
        },
        senderLine
      )
    )
  );
}
