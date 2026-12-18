import MarkdownIt from "markdown-it";
import footnote from "markdown-it-footnote";
import { full as emoji } from "markdown-it-emoji";
import taskLists from "markdown-it-task-lists";
import { katex } from "@mdit/plugin-katex";
import hljs from "highlight.js";
import DOMPurify from "dompurify";

export {
  MarkdownIt,
  footnote,
  emoji,
  taskLists,
  katex,
  hljs,
  DOMPurify
};
