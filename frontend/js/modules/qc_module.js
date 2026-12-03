const QcModule = {
  forceChart: null,
  pollTimer: null,

  // Tab: Master đóng gói & màu tem
  async renderMaster(container) {
    const masters = await ApiClient.request("/api/qc/master");
    container.innerHTML = `
      <div class="space-y-5">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="text-base font-bold text-slate-800 mb-3">Thiết lập Tiêu chuẩn đóng gói & Màu tem Master</h3>
          <form onsubmit="QcModule.saveMaster(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input id="mCode" required placeholder="Mã sản phẩm (VD: NS-CBL-101)" class="px-3 py-2 border rounded-lg text-sm" />
            <input id="mName" required placeholder="Tên linh kiện" class="px-3 py-2 border rounded-lg text-sm" />
            <input id="mCust" required placeholder="Mã khách hàng" class="px-3 py-2 border rounded-lg text-sm" />
            <div class="flex gap-2">
              <input id="mColorName" required placeholder="Tên màu tem" value="Xanh dương" class="flex-1 px-3 py-2 border rounded-lg text-sm" />
              <input id="mColorHex" type="color" value="#2563eb" class="w-11 h-9 border rounded cursor-pointer" />
            </div>
            <input id="mQtyBag" type="number" required placeholder="SL / Túi (pcs)" value="100" class="px-3 py-2 border rounded-lg text-sm" />
            <input id="mBagBox" type="number" required placeholder="Số túi / Thùng" value="10" class="px-3 py-2 border rounded-lg text-sm" />
            <input id="mMinF" type="number" step="0.1" required placeholder="Lực kéo Min (N)" value="18.0" class="px-3 py-2 border rounded-lg text-sm" />
            <div class="flex gap-2">
              <input id="mMaxF" type="number" step="0.1" required placeholder="Lực kéo Max (N)" value="32.0" class="flex-1 px-3 py-2 border rounded-lg text-sm" />
              <button type="submit" class="px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold whitespace-nowrap">Lưu Master</button>
            </div>
          </form>
        </div>

        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="text-base font-bold text-slate-800 mb-3">Bảng Quy cách đóng gói & Ngưỡng kiểm định lực NISSEI</h3>
          <div class="table-responsive border border-slate-200 rounded-lg">
            <table>
              <thead>
                <tr>
                  <th>Mã hàng</th>
                  <th>Tên sản phẩm</th>
                  <th>Khách hàng</th>
                  <th>Quy cách</th>
                  <th>Màu tem quy định</th>
                  <th>Tiêu chuẩn lực (N)</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                ${masters.map(m => `
                  <tr>
                    <td class="font-bold text-blue-700">${m.part_code}</td>
                    <td class="font-medium">${m.part_name}</td>
                    <td>${m.customer_code}</td>
                    <td>${m.qty_per_bag} pcs/bọc × ${m.bags_per_box} bọc/thùng</td>
                    <td><span class="badge text-white" style="background:${m.color_hex}">${m.label_color}</span></td>
                    <td class="font-mono font-bold text-slate-700">${m.min_force_n}N ~ ${m.max_force_n}N</td>
                    <td class="text-xs text-slate-500">${m.notes || '-'}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  async saveMaster(e) {
    e.preventDefault();
    try {
      const res = await ApiClient.request("/api/qc/master", {
        method: "POST",
        body: JSON.stringify({
          part_code: document.getElementById("mCode").value,
          part_name: document.getElementById("mName").value,
          customer_code: document.getElementById("mCust").value,
          qty_per_bag: parseInt(document.getElementById("mQtyBag").value, 10),
          bags_per_box: parseInt(document.getElementById("mBagBox").value, 10),
          label_color: document.getElementById("mColorName").value,
          color_hex: document.getElementById("mColorHex").value,
          min_force_n: parseFloat(document.getElementById("mMinF").value),
          max_force_n: parseFloat(document.getElementById("mMaxF").value),
          notes: ""
        })
      });
      showToast(res.message);
      this.renderMaster(document.getElementById("tabContent"));
    } catch (err) {
      showToast(err.message, true);
    }
  },

  // Tab: Dữ liệu máy đo lực phá (Tự động cập nhật 10 giây/lần từ Backend Python)
  async renderForceMachine(container) {
    container.innerHTML = `
      <div class="space-y-5">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span id="simStatusDot" class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
              <h3 class="text-base font-bold text-slate-800">Giám sát Máy đo lực phá (PULL-TESTER-01)</h3>
              <span id="simStatusBadge" class="badge bg-emerald-100 text-emerald-800">ĐANG CHẠY</span>
            </div>
            <p class="text-xs text-slate-500 mt-1">Máy đo tự động gửi dữ liệu về SQLite mỗi <strong>10 giây/lần</strong>. Tự động đánh giá OK / NG theo Master.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="toggleSimBtn" type="button" onclick="QcModule.toggleForceSimulator()" class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold">
              Tắt máy đo lực
            </button>
            <button type="button" onclick="QcModule.triggerInstantTest()" class="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold">
              Đo thử tức thì ngay
            </button>
            <button type="button" onclick="QcModule.refreshForceData()" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
              Làm mới dữ liệu
            </button>
          </div>
        </div>

        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h4 class="text-sm font-bold text-slate-700 mb-3">Biểu đồ lực kéo đứt (Newton) thời gian thực</h4>
          <div class="h-64 w-full">
            <canvas id="forceChartCanvas"></canvas>
          </div>
        </div>

        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h4 class="text-sm font-bold text-slate-700 mb-3">Nhật ký kết quả đo lực mới nhất</h4>
          <div class="table-responsive border border-slate-200 rounded-lg">
            <table>
              <thead>
                <tr>
                  <th>Thời gian đo</th>
                  <th>Thiết bị</th>
                  <th>Số LOTNO</th>
                  <th>Mã sản phẩm</th>
                  <th>Lực đo được (N)</th>
                  <th>Dải tiêu chuẩn</th>
                  <th>Kết luận QC</th>
                </tr>
              </thead>
              <tbody id="forceTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    await this.refreshForceData();
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (document.getElementById("forceTableBody")) {
        this.refreshForceData();
      } else {
        clearInterval(this.pollTimer);
      }
    }, 5000);
  },

  updateSimulatorUI(isRunning) {
    const btn = document.getElementById("toggleSimBtn");
    const dot = document.getElementById("simStatusDot");
    const badge = document.getElementById("simStatusBadge");

    if (btn) {
      btn.textContent = isRunning ? "Tắt máy đo lực" : "Bật máy đo lực";
      btn.className = isRunning
        ? "px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold"
        : "px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold";
    }
    if (dot) {
      dot.className = isRunning
        ? "w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"
        : "w-2.5 h-2.5 rounded-full bg-slate-400";
    }
    if (badge) {
      badge.textContent = isRunning ? "ĐANG CHẠY" : "ĐÃ TẮT";
      badge.className = isRunning
        ? "badge bg-emerald-100 text-emerald-800"
        : "badge bg-slate-200 text-slate-700";
    }
  },

  async toggleForceSimulator() {
    try {
      const res = await ApiClient.request("/api/qc/force-simulator/toggle", {
        method: "POST"
      });
      this.updateSimulatorUI(Boolean(res.running));
      showToast(res.message || (res.running ? "Đã bật máy đo lực" : "Đã tắt máy đo lực"));
      await this.refreshForceData();
    } catch (err) {
      showToast(err.message, true);
    }
  },

  async triggerInstantTest() {
    try {
      const res = await ApiClient.request("/api/qc/force-simulator/trigger-now", { method: "POST" });
      showToast(`${res.message}: ${res.record.peak_force_n}N (${res.record.result})`);
      await this.refreshForceData();
    } catch (err) {
      showToast(err.message, true);
    }
  },

  async refreshForceData() {
    try {
      const data = await ApiClient.request("/api/qc/force-data?limit=20");
      if (data && data.simulator) {
        this.updateSimulatorUI(Boolean(data.simulator.running));
      }

      const tbody = document.getElementById("forceTableBody");
      if (!tbody) return;

      tbody.innerHTML = data.measurements.map(m => `
        <tr>
          <td class="text-xs font-mono text-slate-600">${m.measured_at}</td>
          <td class="font-semibold">${m.machine_id}</td>
          <td class="text-blue-700 font-semibold">${m.lot_no}</td>
          <td>${m.part_code}</td>
          <td class="font-bold text-base ${m.result === 'OK' ? 'text-emerald-700' : 'text-rose-600'}">${m.peak_force_n.toFixed(2)} N</td>
          <td class="text-xs text-slate-500">${m.min_spec_n}N - ${m.max_spec_n}N</td>
          <td><span class="badge ${m.result === 'OK' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${m.result === 'OK' ? 'ĐẠT (OK)' : 'LỖI (NG)'}</span></td>
        </tr>
      `).join("");

      const ordered = [...data.measurements].reverse();
      const ctx = document.getElementById("forceChartCanvas");
      if (!ctx) return;
      if (this.forceChart) this.forceChart.destroy();

      this.forceChart = new Chart(ctx, {
        type: "line",
        data: {
          labels: ordered.map(x => x.measured_at.split(" ")[1]),
          datasets: [{
            label: "Lực kéo phá (N)",
            data: ordered.map(x => x.peak_force_n),
            borderColor: "#1d4ed8",
            backgroundColor: "rgba(29, 78, 216, 0.1)",
            fill: true,
            tension: 0.3,
            pointBackgroundColor: ordered.map(x => x.result === "OK" ? "#16a34a" : "#dc2626"),
            pointRadius: 5
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } }
        }
      });
    } catch (err) {
      console.error(err);
    }
  }
};
