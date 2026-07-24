import Image from "@tiptap/extension-image";

export type EditorImageSize = "small" | "medium" | "large" | "full";
export type EditorImageLayout = "block" | "half";

export const RichEditorImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      size: {
        default: "full",
        parseHTML: (element) =>
          element.getAttribute("data-size") || element.getAttribute("width") || "full",
        renderHTML: (attributes) => ({
          "data-size": attributes.size || "full",
        }),
      },
      layout: {
        default: "block",
        parseHTML: (element) => element.getAttribute("data-layout") || "block",
        renderHTML: (attributes) => ({
          "data-layout": attributes.layout || "block",
        }),
      },
    };
  },
});
