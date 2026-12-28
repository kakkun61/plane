/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Editor, Extension } from "@tiptap/core";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import { StarterKit } from "@tiptap/starter-kit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnterKeyExtension } from "../enter-key";

const activeDropbarExtensions: string[] = [];
const UtilityStorage = Extension.create({ name: "utility", addStorage: () => ({ activeDropbarExtensions }) });

let editor: Editor;
const onSubmit = vi.fn();

const press = (modifiers: KeyboardEventInit = {}) =>
  editor.view.dom.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...modifiers })
  );
// ProseMirror resolves "Mod" to Ctrl outside macOS, which is what happy-dom reports.
const mod = { ctrlKey: true };

beforeEach(() => {
  onSubmit.mockClear();
  activeDropbarExtensions.length = 0;
  editor = new Editor({
    element: document.createElement("div"),
    content: "<p>hello</p>",
    extensions: [StarterKit, TaskList, TaskItem, UtilityStorage, EnterKeyExtension(onSubmit)],
  });
  editor.commands.setTextSelection(6);
});

afterEach(() => editor.destroy());

describe("EnterKeyExtension", () => {
  it("adds a new line on Enter without submitting", () => {
    press();
    expect(editor.getHTML()).toBe("<p>hello</p><p></p>");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("continues a list on Enter", () => {
    editor.commands.setContent("<ul><li><p>one</p></li></ul>");
    editor.commands.setTextSelection(6);
    press();
    expect(editor.getHTML()).toBe("<ul><li><p>one</p></li><li><p></p></li></ul><p></p>");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits once on Mod+Enter without changing the content", () => {
    press(mod);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(editor.getHTML()).toBe("<p>hello</p>");
  });

  it("does not submit while a dropdown is open", () => {
    activeDropbarExtensions.push("mention");
    press(mod);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
