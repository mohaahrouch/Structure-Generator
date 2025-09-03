import React, { useState } from "react";
import { Rnd } from "react-rnd";
import "./App.css";

export default function GridGenerator() {
  const [rows, setRows] = useState(6);
  const [cols, setCols] = useState(6);
  const [gap, setGap] = useState(5);
  const [items, setItems] = useState([]);

  const cellWidth = 80;
  const cellHeight = 80;

  const addItem = () => {
    // next position based on how many items already exist
    const nextIndex = items.length;
    const row = Math.floor(nextIndex / cols) + 1;
    const col = (nextIndex % cols) + 1;

    const newItem = {
      id: Date.now(),
      rowStart: row,
      colStart: col,
      rowSpan: 1,
      colSpan: 1,
    };
    setItems([...items, newItem]);
  };

  const removeItem = (id) => {
    setItems(items.filter((i) => i.id !== id));
  };

  const updateItem = (id, updates) => {
    setItems(items.map((i) => (i.id === id ? { ...i, ...updates } : i)));
  };

  // --- Generate HTML & CSS ---
  const generatedHTML =
    `<div class="container">` +
    items
      .map((_, idx) => `\n  <div class="item${idx + 1}">Item ${idx + 1}</div>`)
      .join("") +
    `\n</div>`;

  const generatedCSS =
    `.container {
  display: grid;
  grid-template-columns: repeat(${cols}, 1fr);
  grid-template-rows: repeat(${rows}, 1fr);
  gap: ${gap}px;
}` +
    items
      .map(
        (item, idx) => `
.item${idx + 1} {
  grid-column: ${item.colStart} / span ${item.colSpan};
  grid-row: ${item.rowStart} / span ${item.rowSpan};
}`
      )
      .join("");

  // --- Copy to clipboard ---
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      console.log("Copied to clipboard ✅");
    });
  };

  return (
    <div style={{ display: "flex", gap: "20px" }}>
      {/* Controls */}
      <div className="controls">
        <h2>Controls</h2>
        <label>
          Rows:
          <input
            type="number"
            value={rows}
            onChange={(e) => setRows(Number(e.target.value))}
          />
        </label>
        <label>
          Columns:
          <input
            type="number"
            value={cols}
            onChange={(e) => setCols(Number(e.target.value))}
          />
        </label>
        <label>
          Gap:
          <input
            type="number"
            value={gap}
            onChange={(e) => setGap(Number(e.target.value))}
          />
        </label>
        <button onClick={addItem}>Add Div</button>

        {/* HTML Output */}
        <h3>
          Generated HTML{" "}
          <button onClick={() => copyToClipboard(generatedHTML)}>Copy</button>
        </h3>
        <pre>{generatedHTML}</pre>

        {/* CSS Output */}
        <h3>
          Generated CSS{" "}
          <button onClick={() => copyToClipboard(generatedCSS)}>Copy</button>
        </h3>
        <pre>{generatedCSS}</pre>
      </div>

      {/* Grid Preview */}
      <div
        className="grid-preview"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellWidth}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellHeight}px)`,
          gap: `${gap}px`,
          backgroundSize: `${cellWidth}px ${cellHeight}px`,
        }}
      >
        {items.map((item, idx) => (
          <Rnd
            key={item.id}
            bounds="parent"
            grid={[cellWidth + gap, cellHeight + gap]}
            size={{
              width: item.colSpan * (cellWidth + gap) - gap,
              height: item.rowSpan * (cellHeight + gap) - gap,
            }}
            position={{
              x: (item.colStart - 1) * (cellWidth + gap),
              y: (item.rowStart - 1) * (cellHeight + gap),
            }}
            onDragStop={(e, d) => {
              const col = Math.round(d.x / (cellWidth + gap)) + 1;
              const row = Math.round(d.y / (cellHeight + gap)) + 1;
              updateItem(item.id, { colStart: col, rowStart: row });
            }}
            onResizeStop={(e, direction, ref, delta, position) => {
              const colSpan = Math.round(
                ref.offsetWidth / (cellWidth + gap)
              );
              const rowSpan = Math.round(
                ref.offsetHeight / (cellHeight + gap)
              );
              updateItem(item.id, {
                colSpan,
                rowSpan,
                colStart: Math.round(position.x / (cellWidth + gap)) + 1,
                rowStart: Math.round(position.y / (cellHeight + gap)) + 1,
              });
            }}
          >
            <div className="grid-item">
              div{idx + 1}
              <button onClick={() => removeItem(item.id)}>x</button>
            </div>
          </Rnd>
        ))}
      </div>
    </div>
  );
}
