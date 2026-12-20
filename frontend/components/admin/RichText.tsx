"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

function Btn({ label, run, active }: { label: string; run: () => void; active?: boolean }) {
  return (
    <button type="button" className={active ? "on" : ""} onClick={run} aria-pressed={active === undefined ? undefined : active}>{label}</button>
  );
}

// Rich-text editor (free, open source TipTap). Produces HTML; the server cleans it again before saving.
export default function RichText({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } })],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
    editorProps: { attributes: { "aria-label": "Page content" } },
  });
  if (!editor) return <p style={{ color: "#5f6877" }}>Loading editor…</p>;

  function setLink() {
    const prev = editor!.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (https://…). Leave empty to remove the link.", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "" || url === "https://") editor!.chain().focus().unsetLink().run();
    else editor!.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const c = () => editor.chain().focus();
  return (
    <div className="adm-rt">
      <div className="adm-rt-bar" role="toolbar" aria-label="Formatting">
        <Btn label="H2" active={editor.isActive("heading", { level: 2 })} run={() => c().toggleHeading({ level: 2 }).run()} />
        <Btn label="H3" active={editor.isActive("heading", { level: 3 })} run={() => c().toggleHeading({ level: 3 }).run()} />
        <Btn label="B" active={editor.isActive("bold")} run={() => c().toggleBold().run()} />
        <Btn label="I" active={editor.isActive("italic")} run={() => c().toggleItalic().run()} />
        <Btn label="• List" active={editor.isActive("bulletList")} run={() => c().toggleBulletList().run()} />
        <Btn label="1. List" active={editor.isActive("orderedList")} run={() => c().toggleOrderedList().run()} />
        <Btn label="Quote" active={editor.isActive("blockquote")} run={() => c().toggleBlockquote().run()} />
        <Btn label="Link" active={editor.isActive("link")} run={setLink} />
        <Btn label="↶" run={() => c().undo().run()} />
        <Btn label="↷" run={() => c().redo().run()} />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
