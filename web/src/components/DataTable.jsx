const PREVIEW_ROWS = 8;

function DataTable({ dataset }) {
  const shown = dataset.rows.slice(0, PREVIEW_ROWS);

  return (
    <>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            {dataset.header.map(function (name) {
              return <th scope="col" key={name}>{name}</th>;
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map(function (row, i) {
            return (
              <tr key={i}>
                <td>{i + 1}</td>
                {row.map(function (value, j) {
                  return <td key={j}>{value}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="meta">
        рядків: {dataset.rows.length} · колонок: {dataset.header.length}
        {dataset.rows.length > PREVIEW_ROWS && " · показано перші " + PREVIEW_ROWS}
      </p>
    </>
  );
}

export default DataTable;
