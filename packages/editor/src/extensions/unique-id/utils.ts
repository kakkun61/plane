/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { findChildren } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
// types
import type { UniqueIDOptions } from "./extension";

const setMissingIds = (tr: Transaction, options: UniqueIDOptions) => {
  const { types, attributeName, generateUniqueID } = options;

  const nodesWithoutId = findChildren(
    tr.doc,
    (node) => types.includes(node.type.name) && node.attrs[attributeName] === null
  );

  nodesWithoutId.forEach(({ node, pos }) => {
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      [attributeName]: generateUniqueID({ node, pos }),
    });
  });
};

/**
 * Utility function to create IDs for nodes that don't have them
 */
export const createIdsForView = (view: EditorView, options: UniqueIDOptions) => {
  const { state } = view;
  const { tr, doc } = state;

  // size > 2 means more than just the default empty paragraph
  const hasContent = doc.content.size > 2;
  if (!hasContent) {
    return;
  }

  setMissingIds(tr, options);

  tr.setMeta("addToHistory", false);
  tr.setMeta("uniqueIdOnlyChange", true);

  view.dispatch(tr);
};

/**
 * Utility function to create the IDs that were held back during an IME composition.
 * Unlike `createIdsForView`, it follows an edit by the user, so it is not marked as an id-only change.
 */
export const createIdsAfterComposition = (view: EditorView, options: UniqueIDOptions) => {
  // a new composition has its own end
  if (view.isDestroyed || view.composing) {
    return;
  }

  const { doc, storedMarks, tr } = view.state;

  // the composition was cancelled in an empty document
  if (doc.content.size <= 2) {
    return;
  }

  setMissingIds(tr, options);

  if (!tr.docChanged) {
    return;
  }

  // `tr.setNodeMarkup` resets the stored marks
  tr.setStoredMarks(storedMarks);
  tr.setMeta("addToHistory", false);

  view.dispatch(tr);
};
