export function parseSpecifications(text = "") {
  return (text || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const separator = line.indexOf(":");
    if (separator > 0 && line.slice(separator + 1).trim()) {
      return { label: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() };
    }
    return { label: "", value: line };
  });
}

export function formatSpecifications(rows) {
  return rows.map(({ label, value }) => {
    label = label.trim();
    value = value.trim();
    if (label && !value) throw new Error("Nhập giá trị cho thông số “" + label + "”.");
    if (label.includes(":")) throw new Error("Tên thông số không được chứa dấu hai chấm.");
    return label ? label + ": " + value : value;
  }).filter(Boolean).join("\n");
}
