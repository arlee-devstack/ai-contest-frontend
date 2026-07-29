import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { uploadEditorImage } from "./editorImageUpload";

export const ClipboardImagePaste = Extension.create({
  name: "clipboardImagePaste",

  addProseMirrorPlugins() {
    const editor = this.editor;

    return [
      new Plugin({
        key: new PluginKey("clipboardImagePaste"),
        props: {
          handlePaste(view, event) {
            if (!editor.isEditable) return false;

            // 문서, PDF, 웹페이지에서 복사한 내용은 텍스트와 이미지 파일을
            // 클립보드에 함께 담기도 한다. 이 경우 텍스트를 우선해야
            // 일반 문자열과 수식이 이미지 붙여넣기 처리에 가로막히지 않는다.
            const clipboardText = event.clipboardData?.getData("text/plain");
            if (clipboardText?.trim()) return false;

            const imageFile = Array.from(event.clipboardData?.files ?? []).find(
              (file) => file.type.startsWith("image/")
            );
            if (!imageFile) return false;

            event.preventDefault();

            void uploadEditorImage(imageFile)
              .then((uploaded) => {
                const imageNode = view.state.schema.nodes.image?.create({
                  src: uploaded.url,
                  alt: imageFile.name || "클립보드 이미지",
                  size: "full",
                  layout: "block",
                });
                if (!imageNode) throw new Error("이미지 노드를 만들 수 없습니다.");

                view.dispatch(
                  view.state.tr.replaceSelectionWith(imageNode).scrollIntoView()
                );
                view.focus();
              })
              .catch((error) => {
                console.error(error);
                window.alert("클립보드 이미지 업로드 중 오류가 발생했습니다.");
              });

            return true;
          },
        },
      }),
    ];
  },
});
