/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Editor } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UniqueID } from "../unique-id/extension";

let editor: Editor;

const paragraphId = () => editor.state.doc.firstChild?.attrs.id;
const compose = (type: string) => editor.view.dom.dispatchEvent(new CompositionEvent(type, { bubbles: true }));

beforeEach(() => {
  vi.useFakeTimers();
  editor = new Editor({
    element: document.createElement("div"),
    content: "<p></p>",
    extensions: [StarterKit, UniqueID.configure({ types: ["paragraph"] })],
  });
  vi.runAllTimers();
});

afterEach(() => {
  editor.destroy();
  vi.useRealTimers();
});

describe("UniqueID during an IME composition", () => {
  it("adds an id on the first character without a composition", () => {
    editor.commands.insertContent("a");
    expect(paragraphId()).toBeTruthy();
  });

  it("keeps the paragraph node while composing and adds the id afterwards", () => {
    const paragraph = editor.view.dom.querySelector("p");

    compose("compositionstart");
    editor.view.dispatch(editor.state.tr.insertText("に", 1));
    expect(paragraphId()).toBeNull();
    expect(editor.view.dom.querySelector("p")).toBe(paragraph);

    compose("compositionend");
    vi.runAllTimers();
    expect(paragraphId()).toBeTruthy();
    expect(editor.getText()).toBe("に");
  });

  it("does not add an id when the composition is cancelled in an empty document", () => {
    compose("compositionstart");
    compose("compositionend");
    vi.runAllTimers();
    expect(paragraphId()).toBeNull();
  });
});
