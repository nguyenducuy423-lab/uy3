const TraceModule = {
  async render(container) {
    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 md:p-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          <div>
            <h2 class="text-lg font-bold text-slate-800">Tra cứu & Truy xuất nguồn gốc</h2>
            <p class="text-xs text-slate-500">Tìm kiếm tức thì theo số LOTNO, mã sản phẩm, mã tem hoặc số đơn hàng PO</p>
          </div>
          <div class="flex gap-2 w-full md:w-auto">
            <input id="traceInput" type="text" placeholder="Nhập LOTNO, mã hàng, mã tem..."
              class="flex-1 md:w-72 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-600" />
            <button onclick="TraceModule.search()" class="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium whitespace-nowrap">
              Truy xuất
            </button>
          </div>
        </div>
        <div id="traceResultArea" class="space-y-6"></div>
      </div>
    `;
    document.getElementById("traceInput").addEventListener("keyup", (e) => {
      if (e.key === "Enter") TraceModule.search();
    });
    await this.search();
  },

  async search() {
    const q = document.getElementById("traceInput")?.value || "";
    const area = document.getElementById("traceResultArea");
    try {
      const data = await ApiClient.request(`/api/inventory/trace?q=${encodeURIComponent(q)}`);
      area.innerHTML = `
        <div>
          <h3 class="text-sm font-bold text-slate-700 mb-2">1. Thông tin Lô hàng (LOTNO) tìm thấy (${data.lots.length})</h3>
          <div class="table-responsive border border-slate-200 rounded-lg">
            <table>
              <thead>
                <tr>
                  <th>Số LOTNO</th>
                  <th>Mã sản phẩm</th>
                  <th>Tên sản phẩm</th>
                  <th>Màu tem</th>
                  <th>Tồn khả dụng</th>
                  <th>Vị trí</th>
                  <th>Trạng thái QC</th>
                </tr>
              </thead>
              <tbody>
                ${data.lots.map(l => `
                  <tr>
                    <td class="font-bold text-blue-700">${l.lot_no}</td>
                    <td class="font-semibold">${l.part_code}</td>
                    <td>${l.part_name || '-'}</td>
                    <td><span class="badge text-white" style="background:${l.color_hex || '#64748b'}">${l.label_color || '-'}</span></td>
                    <td class="font-bold text-emerald-700">${l.qty_available.toLocaleString()} pcs</td>
                    <td>${l.location}</td>
                    <td><span class="badge ${l.qc_status === 'OK' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${l.qc_status}</span></td>
                  </tr>
                `).join("") || `<tr><td colspan="7" class="text-center text-slate-400 py-4">Không tìm thấy lô hàng phù hợp</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 class="text-sm font-bold text-slate-700 mb-2">2. Lịch sử biến động Nhập / Xuất (${data.transactions.length})</h3>
          <div class="table-responsive border border-slate-200 rounded-lg">
            <table>
              <thead>
                <tr>
                  <th>Mã phiếu</th>
                  <th>Loại GD</th>
                  <th>Số LOTNO</th>
                  <th>Mã hàng</th>
                  <th>Số lượng</th>
                  <th>Chế độ / PO</th>
                  <th>Người thực hiện</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                ${data.transactions.map(t => `
                  <tr>
                    <td class="font-mono text-xs font-semibold">${t.tx_code}</td>
                    <td><span class="badge ${t.tx_type === 'IN' || t.tx_type === 'REWORK_IN' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'}">${t.tx_type === 'IN' ? 'Nhập kho' : t.tx_type === 'OUT' ? 'Xuất hàng' : 'Nhập lại'}</span></td>
                    <td class="font-semibold">${t.lot_no}</td>
                    <td>${t.part_code}</td>
                    <td class="font-bold">${t.qty.toLocaleString()}</td>
                    <td>${t.po_number || t.export_mode || '-'}</td>
                    <td>${t.operator}</td>
                    <td class="text-xs text-slate-500">${t.created_at}</td>
                  </tr>
                `).join("") || `<tr><td colspan="8" class="text-center text-slate-400 py-4">Chưa có giao dịch</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } catch (err) {
      showToast(err.message, true);
    }
  }
};
