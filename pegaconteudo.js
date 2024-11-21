const content = document.documentElement.outerHTML;
const blob = new Blob([content], { type: "text/html" });
const link = document.createElement("a");
link.href = URL.createObjectURL(blob);
link.download = "indices.html"; // Nome do arquivo a ser salvo
link.click();