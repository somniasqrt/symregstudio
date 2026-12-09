import katex from "katex";

function Formula({ latex, display }) {
  const html = katex.renderToString(latex, {
    throwOnError: false,
    displayMode: Boolean(display),
  });
  return <span className="formula-tex" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default Formula;
