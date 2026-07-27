"use client";

import { App } from "antd";
import { useEffect } from "react";

function isEditableContent(element: Element) {
  return element.closest('.ProseMirror[contenteditable="true"]') !== null;
}

export default function ExternalLinkWarning() {
  const { modal } = App.useApp();

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>(
        ".notice-editor-content a[href]"
      );
      if (!anchor || isEditableContent(anchor)) return;

      let destination: URL;
      try {
        destination = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (
        !["http:", "https:"].includes(destination.protocol) ||
        destination.origin === window.location.origin
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      modal.confirm({
        title: "외부 사이트로 이동",
        content: `${destination.hostname} 사이트로 이동합니다. 계속하시겠습니까?`,
        okText: "이동",
        cancelText: "취소",
        onOk: () => {
          if (anchor.target === "_blank") {
            window.open(destination.href, "_blank", "noopener,noreferrer");
            return;
          }
          window.location.assign(destination.href);
        },
      });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [modal]);

  return null;
}
