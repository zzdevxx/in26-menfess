import React from "react";

export interface JpgCardInput {
  eventName: string;
  drawNumber?: number | null;
  recipientName: string;
  senderName: string;
  message: string;
  backgroundSrc?: string;
  messageFontSize?: number;
}

/**
 * Safe text area measured from the export artwork: left edge at the end of the
 * "CHRISTMAS MENFESS" line, right edge at the start of the bottom URL, top at
 * the header text and bottom at the URL text.
 */
export const MESSAGE_BOX = {
  left: 530,
  top: 119,
  width: 1345,
  height: 480,
};

const BOX_PADDING = 12;
const LABEL_SPACE = 114;
const LABEL_SIZE = 44;
const FONT_TIERS = [240, 200, 160, 130, 110, 96, 84, 76, 68, 60, 52, 46, 40, 34, 30];

/** Inner area of the invisible box, shared with the browser-side measurer. */
export function messageBoxLimits(): { width: number; height: number } {
  return {
    width: MESSAGE_BOX.width - BOX_PADDING * 2,
    height: MESSAGE_BOX.height - BOX_PADDING * 2 - LABEL_SPACE,
  };
}

/**
 * Picks the largest tier whose estimated line count still fits the box, so the
 * message fills the area without spilling out of it.
 */
export function resolveMessageFontSize(length: number): number {
  const { width: usableWidth, height: usableHeight } = messageBoxLimits();
  const chars = Math.max(1, length);

  for (const size of FONT_TIERS) {
    // Average glyph width of Plus Jakarta Sans at this size.
    const charsPerLine = Math.max(8, Math.floor(usableWidth / (size * 0.53)));
    const lines = Math.ceil(chars / charsPerLine);
    if (lines * size * 1.3 <= usableHeight) return size;
  }
  return 26;
}

export function resolveSenderLine(input: JpgCardInput): string {
  return `Dari: ${input.senderName}`;
}

export function buildMenfessCardElement(input: JpgCardInput): React.ReactElement {
  const senderLine = resolveSenderLine(input);
  const msgFontSize = input.messageFontSize ?? resolveMessageFontSize(input.message.length);
  const msgWeight = msgFontSize <= 60 ? 600 : 400;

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
          position: "absolute",
          left: `${MESSAGE_BOX.left}px`,
          top: `${MESSAGE_BOX.top}px`,
          width: `${MESSAGE_BOX.width}px`,
          height: `${MESSAGE_BOX.height}px`,
          boxSizing: "border-box",
          padding: `${BOX_PADDING}px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Cinzel",
            fontWeight: 600,
            fontSize: `${LABEL_SIZE}px`,
            lineHeight: 1.1,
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
            marginTop: "8px",
            maxWidth: "100%",
            fontSize: `${msgFontSize}px`,
            fontWeight: msgWeight,
            lineHeight: 1.3,
            color: "#ffffff",
            wordBreak: "break-word",
            overflowWrap: "break-word",
          },
        },
        `"${input.message}"`
      ),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            marginTop: "8px",
            fontSize: `${LABEL_SIZE}px`,
            lineHeight: 1.1,
            color: "#f6f1ad",
          },
        },
        senderLine.toUpperCase()
      )
    )
  );
}
