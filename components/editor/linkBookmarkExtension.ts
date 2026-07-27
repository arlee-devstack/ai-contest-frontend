import { mergeAttributes, Node } from "@tiptap/core";

export type LinkBookmarkAttributes = {
  href: string;
  title: string;
  description?: string;
  imageUrl?: string | null;
  siteName: string;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    linkBookmark: {
      setLinkBookmark: (attributes: LinkBookmarkAttributes) => ReturnType;
    };
  }
}

export const LinkBookmark = Node.create({
  name: "linkBookmark",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      href: {
        default: "",
        parseHTML: (element) => element.getAttribute("href") ?? "",
      },
      title: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-title") ?? "",
      },
      description: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-description") ?? "",
      },
      imageUrl: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-image-url"),
      },
      siteName: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-site-name") ?? "",
      },
    };
  },

  parseHTML() {
    return [{ tag: "a[data-link-bookmark]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const href = String(HTMLAttributes.href ?? "");
    const title = String(HTMLAttributes.title ?? href);
    const description = String(HTMLAttributes.description ?? "");
    const imageUrl =
      typeof HTMLAttributes.imageUrl === "string" && HTMLAttributes.imageUrl
        ? HTMLAttributes.imageUrl
        : null;
    const siteName = String(HTMLAttributes.siteName ?? "");

    const thumbnail = imageUrl
      ? [
          "div",
          { class: "link-bookmark-thumbnail" },
          ["img", { src: imageUrl, alt: "", loading: "lazy" }],
        ]
      : ["div", { class: "link-bookmark-thumbnail link-bookmark-placeholder" }, "↗"];

    return [
      "a",
      mergeAttributes(this.options.HTMLAttributes, {
        href,
        target: "_blank",
        rel: "noopener noreferrer",
        class: "link-bookmark",
        "data-link-bookmark": "",
        "data-title": title,
        "data-description": description,
        "data-image-url": imageUrl,
        "data-site-name": siteName,
      }),
      thumbnail,
      [
        "div",
        { class: "link-bookmark-body" },
        ["div", { class: "link-bookmark-title" }, title],
        ...(description
          ? [["div", { class: "link-bookmark-description" }, description]]
          : []),
        ["div", { class: "link-bookmark-site" }, siteName],
      ],
    ];
  },

  addCommands() {
    return {
      setLinkBookmark:
        (attributes: LinkBookmarkAttributes) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: attributes }),
    };
  },
});
