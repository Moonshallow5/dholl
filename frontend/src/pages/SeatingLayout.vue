<template>
  <AppNavigation>
    <div class="seating-page" :class="{ 'seating-page--preview': previewMode }">
      <aside class="guest-panel">
        <div class="guest-panel-inner">
          <div class="panel-kicker">Guest list</div>

          <v-text-field
            v-model="guestSearch"
            class="guest-search"
            density="compact"
            variant="solo-filled"
            flat
            hide-details
            single-line
            placeholder="Search guests..."
            prepend-inner-icon="mdi-magnify"
            clearable
          />

          <div class="filter-tabs">
            <button
              type="button"
              class="filter-tab"
              :class="{ 'filter-tab--active': guestFilterTab === 'all' }"
              @click="guestFilterTab = 'all'"
            >
              All
            </button>
            <button
              type="button"
              class="filter-tab"
              :class="{ 'filter-tab--active': guestFilterTab === 'unassigned' }"
              @click="guestFilterTab = 'unassigned'"
            >
              Unassigned
            </button>
            <button
              type="button"
              class="filter-tab"
              :class="{ 'filter-tab--active': guestFilterTab === 'seated' }"
              @click="guestFilterTab = 'seated'"
            >
              Seated
            </button>
          </div>

          <v-alert
            v-if="!layoutEnabled"
            type="warning"
            density="compact"
            variant="tonal"
            class="mt-2"
          >
            Sign in to load guests and edit the layout.
          </v-alert>

          <div class="guest-list">
            <div v-if="!filteredGuests.length" class="guest-list-empty">
              No guests match this view.
            </div>
            <div
              v-for="guest in filteredGuests"
              :key="guest.id"
              class="guest-row"
            >
              <div class="guest-avatar" :style="{ background: avatarColor(guest.id) }">
                {{ guestInitials(guest) }}
              </div>
              <div class="guest-meta">
                <div class="guest-name">{{ guest.firstName }} {{ guest.lastName }}</div>
                <div class="guest-sub">RSVP guest</div>
              </div>
              <div class="guest-tags">
                <span
                  class="status-pill"
                  :class="
                    guestAssignedTableMap[guest.id]
                      ? 'status-pill--seated'
                      : 'status-pill--open'
                  "
                >
                  {{ guestAssignedTableMap[guest.id] ? "Seated" : "Open" }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main class="canvas-region">
        <header class="canvas-toolbar">
          <h1 class="canvas-title poppins">Seating layout</h1>
          <div class="canvas-toolbar-actions">
            <v-btn
              variant="outlined"
              class="toolbar-btn"
              prepend-icon="mdi-table-furniture"
              :disabled="!layoutEnabled"
              @click="addTable('round')"
            >
              Round table
            </v-btn>
            <v-btn
              variant="outlined"
              class="toolbar-btn"
              prepend-icon="mdi-table"
              :disabled="!layoutEnabled"
              @click="addTable('rect')"
            >
              Rect table
            </v-btn>
            <v-btn
              variant="outlined"
              class="toolbar-btn"
              :class="{ 'toolbar-btn--active': previewMode }"
              prepend-icon="mdi-eye-outline"
              @click="previewMode = !previewMode"
            >
              Preview
            </v-btn>
            <v-menu location="bottom end">
              <template #activator="{ props }">
                <v-btn v-bind="props" variant="text" icon="mdi-dots-vertical" class="toolbar-icon" />
              </template>
              <v-list density="compact" class="more-menu">
                <v-list-item
                  title="Add stage"
                  prepend-icon="mdi-drama-masks"
                  :disabled="!layoutEnabled"
                  @click="addShape('stage')"
                />
                <v-list-item
                  title="Add wall (rectangle)"
                  prepend-icon="mdi-wall"
                  :disabled="!layoutEnabled"
                  @click="addWall('rect')"
                />
                <v-list-item
                  title="Add wall (oval)"
                  prepend-icon="mdi-ellipse-outline"
                  :disabled="!layoutEnabled"
                  @click="addWall('oval')"
                />
                <v-divider class="my-1" />
                <v-list-item
                  title="Assign all guests to tables"
                  prepend-icon="mdi-account-multiple-check"
                  :disabled="!layoutEnabled || !tables.length || !guests.length"
                  @click="assignAllGuestsToTables"
                />
                <v-list-item
                  title="Clear layout"
                  prepend-icon="mdi-delete-sweep"
                  base-color="error"
                  :disabled="!layoutEnabled"
                  @click="clearLayout"
                />
              </v-list>
            </v-menu>
          </div>
        </header>

        <div
          ref="canvasRef"
          class="layout-canvas"
          :class="{ 'layout-canvas--no-edit': previewMode || !layoutEnabled }"
        >
          <div class="entrance-badge">Entrance</div>
          <div class="canvas-objects">
            <div
              v-for="obj in layout.objects"
              :key="obj.id"
              class="layout-object"
              :class="[
                `layout-object--${obj.kind}`,
                obj.kind === 'table' ? `layout-object--${obj.shape}` : '',
                obj.kind === 'wall' ? `layout-object--wall-${obj.shape || 'rect'}` : '',
                { 'layout-object--selected': selectedObjectId === obj.id },
                obj.kind === 'table' ? tableAccentClass(obj) : '',
              ]"
              :style="objectStyle(obj)"
              @pointerdown="onObjectPointerDown($event, obj)"
              @contextmenu.prevent="showContextMenu($event, obj)"
            >
              <template v-if="obj.kind === 'table'">
                <div class="table-ring" aria-hidden="true">
                  <span
                    v-for="i in Number(obj.seats) || 0"
                    :key="i"
                    class="seat-marker"
                    :style="seatMarkerStyle(i - 1, Number(obj.seats) || 0, obj.shape)"
                  />
                </div>
                <div class="table-face">
                  <div class="object-label">{{ obj.label }}</div>
                  <div class="object-subtitle">
                    {{ filledSeatCount(obj) }}/{{ obj.seats }} seats
                  </div>
                </div>
              </template>
              <template v-else>
                <div class="object-label">{{ obj.label }}</div>
              </template>
              <template v-if="!previewMode && layoutEnabled && obj.kind === 'wall'">
                <div
                  class="resize-handle resize-handle--nw"
                  @pointerdown.stop.prevent="startResize($event, obj.id, 'nw')"
                />
                <div
                  class="resize-handle resize-handle--ne"
                  @pointerdown.stop.prevent="startResize($event, obj.id, 'ne')"
                />
                <div
                  class="resize-handle resize-handle--sw"
                  @pointerdown.stop.prevent="startResize($event, obj.id, 'sw')"
                />
                <div
                  class="resize-handle resize-handle--se"
                  @pointerdown.stop.prevent="startResize($event, obj.id, 'se')"
                />
              </template>
            </div>
          </div>
        </div>
      </main>

      <v-navigation-drawer
        v-model="tableDrawerOpen"
        location="right"
        temporary
        width="360"
        class="table-seat-drawer"
        scrim
      >
        <div v-if="selectedTable" class="drawer-body">
          <div class="drawer-head">
            <div class="drawer-title poppins">{{ selectedTable.label || "Table" }}</div>
            <div class="drawer-sub">
              {{ filledSeatCount(selectedTable) }} of {{ selectedTable.seats }} seats filled
            </div>
            <div class="drawer-progress">
              <div
                class="drawer-progress-fill"
                :style="{
                  width: `${(filledSeatCount(selectedTable) / Math.max(1, selectedTable.seats)) * 100}%`,
                }"
              />
            </div>
          </div>

          <div class="drawer-fields">
            <v-text-field
              v-model="selectedTable.label"
              label="Table name"
              variant="outlined"
              density="compact"
              hide-details
              class="mb-3"
              @update:model-value="onTableLabelSeatsChange"
            />
            <v-text-field
              v-model.number="selectedTable.seats"
              type="number"
              min="1"
              max="24"
              label="Number of seats"
              variant="outlined"
              density="compact"
              hide-details
              class="mb-2"
              @update:model-value="onTableLabelSeatsChange"
            />
          </div>

          <div class="drawer-section-title">Seats</div>
          <v-list class="seat-list" density="comfortable">
            <v-list-item
              v-for="(_, seatIdx) in selectedTableSeatGuestIds"
              :key="seatIdx"
              class="seat-list-item"
            >
              <template #prepend>
                <span class="seat-slot-label">Seat {{ seatIdx + 1 }}</span>
              </template>
              <v-select
                :model-value="selectedTableSeatGuestIds[seatIdx]"
                class="seat-guest-select"
                density="compact"
                variant="outlined"
                hide-details
                clearable
                placeholder="Empty"
                :items="seatGuestSelectItems(seatIdx)"
                item-title="title"
                item-value="value"
                style="background-color: white;"
                @update:model-value="setSeatGuest(selectedTable.id, seatIdx, $event)"
              />
            </v-list-item>
          </v-list>

          <div class="drawer-actions">
            <v-btn block variant="outlined" color="error" class="mt-4" @click="deleteSelectedTable">
              Delete table
            </v-btn>
          </div>
        </div>

        <div v-else class="drawer-body drawer-body--empty text-medium-emphasis">
          Select a table on the canvas to view seat assignments.
        </div>
      </v-navigation-drawer>

      <v-menu
        v-model="contextMenuOpen"
        :style="{ position: 'fixed', left: `${contextMenuX}px`, top: `${contextMenuY}px` }"
        location="bottom start"
        :close-on-content-click="true"
      >
        <v-list v-if="contextMenuObject" density="compact" class="context-menu-list" min-width="200">
          <v-list-item
            v-if="contextMenuObject.kind === 'table'"
            prepend-icon="mdi-seat"
            title="Edit seats"
            @click="contextMenuEditSeats"
          />
          <v-list-item
            prepend-icon="mdi-delete-outline"
            :title="contextMenuDeleteLabel"
            base-color="error"
            @click="contextMenuDelete"
          />
        </v-list>
      </v-menu>
    </div>
  </AppNavigation>
</template>

<script>
import { mapGetters } from "vuex";
import AppNavigation from "@/components/AppNavigation.vue";
import { fetchRsvpResponses } from "@/services/rsvpResponsesApi.js";

const PALETTE = ["#c084fc", "#7dd3fc", "#fcd34d", "#86efac", "#fdba74", "#a5b4fc"];

function makeLayoutObjectId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default {
  name: "SeatingLayout",
  components: { AppNavigation },
  data() {
    return {
      guests: [],
      layout: {
        objects: [],
      },
      selectedObjectId: null,
      dragging: null,
      resizing: null,
      tableDrawerOpen: false,
      guestSearch: "",
      guestFilterTab: "all",
      previewMode: false,
      defaultTableSeats: {
        round: 6,
        rect: 6,
      },
      contextMenuOpen: false,
      contextMenuX: 0,
      contextMenuY: 0,
      contextMenuObjectId: null,
    };
  },
  computed: {
    ...mapGetters(["token", "couple"]),
    layoutEnabled() {
      return Boolean(this.token && this.couple?.id != null);
    },
    layoutStorageKey() {
      const cid = this.couple?.id ?? "anonymous";
      return `seating_layout_v1:${cid}`;
    },
    selectedObject() {
      return this.layout.objects.find(obj => obj.id === this.selectedObjectId) || null;
    },
    selectedTable() {
      return this.selectedObject?.kind === "table" ? this.selectedObject : null;
    },
    contextMenuObject() {
      if (!this.contextMenuObjectId) {
        return null;
      }
      return this.layout.objects.find(obj => obj.id === this.contextMenuObjectId) || null;
    },
    contextMenuDeleteLabel() {
      const kind = this.contextMenuObject?.kind;
      if (kind === "table") {
        return "Delete table";
      }
      if (kind === "wall") {
        return "Delete wall";
      }
      if (kind === "stage") {
        return "Delete stage";
      }
      return "Delete";
    },
    selectedTableSeatGuestIds() {
      if (!this.selectedTable) {
        return [];
      }
      this.ensureSeatGuestIds(this.selectedTable);
      return this.selectedTable.seatGuestIds;
    },
    tables() {
      return this.layout.objects.filter(obj => obj.kind === "table");
    },
    tableOrderIndex() {
      const m = {};
      this.tables.forEach((t, i) => {
        m[t.id] = i;
      });
      return m;
    },
    guestAssignedTableMap() {
      const map = {};
      for (const table of this.tables) {
        this.ensureSeatGuestIds(table);
        const tableLabel = table.label || "Table";
        for (const guestId of table.seatGuestIds) {
          if (guestId != null) {
            map[guestId] = tableLabel;
          }
        }
      }
      return map;
    },
    filteredGuests() {
      const q = this.guestSearch.trim().toLowerCase();
      return this.guests.filter(g => {
        const name = `${g.firstName || ""} ${g.lastName || ""}`.trim().toLowerCase();
        const match = !q || name.includes(q);
        const seated = Boolean(this.guestAssignedTableMap[g.id]);
        if (!match) {
          return false;
        }
        if (this.guestFilterTab === "unassigned") {
          return !seated;
        }
        if (this.guestFilterTab === "seated") {
          return seated;
        }
        return true;
      });
    },
  },
  watch: {
    layoutEnabled() {
      this.loadLayout();
      this.loadGuests();
    },
    selectedObjectId(id) {
      if (!id) {
        return;
      }
      const obj = this.layout.objects.find(o => o.id === id);
      if (obj?.kind !== "table" && this.tableDrawerOpen) {
        this.tableDrawerOpen = false;
      }
    },
  },
  mounted() {
    this.loadLayout();
    this.loadGuests();
    window.addEventListener("keydown", this.onLayoutKeyDown);
  },
  beforeUnmount() {
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("keydown", this.onLayoutKeyDown);
  },
  methods: {
    avatarColor(guestId) {
      const idx = Math.abs(Number(guestId)) % PALETTE.length;
      return PALETTE[idx];
    },
    guestInitials(guest) {
      const a = (guest.firstName || "").trim().charAt(0);
      const b = (guest.lastName || "").trim().charAt(0);
      return `${a}${b}`.toUpperCase() || "?";
    },
    ensureSeatGuestIds(table) {
      if (!table || table.kind !== "table") {
        return;
      }
      const n = Math.min(48, Math.max(1, Number(table.seats) || 8));
      table.seats = n;
      if (!Array.isArray(table.seatGuestIds)) {
        const legacy = Array.isArray(table.guestIds) ? table.guestIds : [];
        table.seatGuestIds = Array.from({ length: n }, (_, i) => legacy[i] ?? null);
      }
      while (table.seatGuestIds.length < n) {
        table.seatGuestIds.push(null);
      }
      if (table.seatGuestIds.length > n) {
        table.seatGuestIds = table.seatGuestIds.slice(0, n);
      }
      delete table.guestIds;
    },
    filledSeatCount(table) {
      this.ensureSeatGuestIds(table);
      return table.seatGuestIds.filter(id => id != null).length;
    },
    tableAccentClass(obj) {
      if (obj.kind !== "table") {
        return "";
      }
      const i = this.tableOrderIndex[obj.id] ?? 0;
      return i % 2 === 0 ? "layout-object--accent-a" : "layout-object--accent-b";
    },
    seatGuestSelectItems(seatIdx) {
      if (!this.selectedTable) {
        return [{ title: "— Empty —", value: null }];
      }
      const blocked = new Set();
      for (const t of this.tables) {
        this.ensureSeatGuestIds(t);
        t.seatGuestIds.forEach((gid, si) => {
          if (!gid) {
            return;
          }
          if (t.id === this.selectedTable.id && si === seatIdx) {
            return;
          }
          blocked.add(gid);
        });
      }
      const current = this.selectedTable.seatGuestIds[seatIdx];
      const items = [{ title: "— Empty —", value: null }];
      for (const g of this.guests) {
        if (blocked.has(g.id) && g.id !== current) {
          continue;
        }
        items.push({
          title: `${g.firstName || ""} ${g.lastName || ""}`.trim() || `Guest #${g.id}`,
          value: g.id,
        });
      }
      return items;
    },
    setSeatGuest(tableId, seatIdx, guestId) {
      const table = this.layout.objects.find(o => o.id === tableId);
      if (!table || table.kind !== "table") {
        return;
      }
      this.ensureSeatGuestIds(table);
      const next = guestId === undefined ? null : guestId;
      table.seatGuestIds[seatIdx] = next;
      this.persistLayout();
    },
    onTableLabelSeatsChange() {
      const t = this.selectedTable;
      if (!t) {
        return;
      }
      this.ensureSeatGuestIds(t);
      if (t.shape === "round" || t.shape === "rect") {
        this.defaultTableSeats[t.shape] = t.seats;
      }
      this.persistLayout();
    },
    deleteObject(objectId) {
      const obj = this.layout.objects.find(o => o.id === objectId);
      if (!obj) {
        return;
      }
      this.layout.objects = this.layout.objects.filter(o => o.id !== objectId);
      if (this.selectedObjectId === objectId) {
        this.selectedObjectId = null;
      }
      if (obj.kind === "table") {
        this.tableDrawerOpen = false;
      }
      this.persistLayout();
    },
    deleteSelectedTable() {
      if (!this.selectedTable) {
        return;
      }
      this.deleteObject(this.selectedTable.id);
    },
    showContextMenu(event, obj) {
      if (this.previewMode || !this.layoutEnabled) {
        return;
      }
      if (obj.kind !== "table" && obj.kind !== "wall" && obj.kind !== "stage") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.dragging = null;
      this.resizing = null;
      this.selectedObjectId = obj.id;
      this.contextMenuX = event.clientX;
      this.contextMenuY = event.clientY;
      this.contextMenuObjectId = obj.id;
      this.contextMenuOpen = true;
    },
    contextMenuEditSeats() {
      const obj = this.contextMenuObject;
      if (!obj || obj.kind !== "table") {
        return;
      }
      this.selectedObjectId = obj.id;
      this.tableDrawerOpen = true;
      this.contextMenuOpen = false;
    },
    contextMenuDelete() {
      if (!this.contextMenuObjectId) {
        return;
      }
      this.deleteObject(this.contextMenuObjectId);
      this.contextMenuOpen = false;
      this.contextMenuObjectId = null;
    },
    onLayoutKeyDown(event) {
      if (!this.layoutEnabled || this.previewMode) {
        return;
      }
      if (event.key !== "Delete" && event.key !== "Backspace") {
        return;
      }
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) {
        return;
      }
      if (this.selectedObject?.kind !== "table") {
        return;
      }
      event.preventDefault();
      this.deleteObject(this.selectedObject.id);
    },
    objectStyle(obj) {
      return {
        left: `${obj.x}px`,
        top: `${obj.y}px`,
        width: `${obj.w}px`,
        height: `${obj.h}px`,
      };
    },
    seatMarkerStyle(index, total, shape) {
      if (!total) {
        return { display: "none" };
      }
      const t = index / total;
      if (shape === "round") {
        const angle = t * Math.PI * 2 - Math.PI / 2;
        const r = 46;
        const x = 50 + r * Math.cos(angle);
        const y = 50 + r * Math.sin(angle);
        return {
          left: `${x}%`,
          top: `${y}%`,
          transform: "translate(-50%, -50%)",
        };
      }
      const cols = Math.min(total, 8);
      const row = Math.floor(index / cols);
      const col = index % cols;
      const rows = Math.ceil(total / cols);
      return {
        left: `${((col + 0.5) / cols) * 100}%`,
        top: `${((row + 0.5) / rows) * 100}%`,
        transform: "translate(-50%, -50%)",
      };
    },
    addTable(shape) {
      const n = this.tables.length + 1;
      const label = shape === "round" ? `Table ${n}` : `Table ${n}`;
      const seats = Math.min(
        48,
        Math.max(1, Number(this.defaultTableSeats[shape]) || 6),
      );
      const obj = {
        id: makeLayoutObjectId(),
        kind: "table",
        shape,
        x: 120 + ((n - 1) % 3) * 48,
        y: 140 + Math.floor((n - 1) / 3) * 56,
        w: shape === "round" ? 130 : 170,
        h: shape === "round" ? 130 : 100,
        seats,
        label,
        seatGuestIds: Array.from({ length: seats }, () => null),
      };
      this.layout.objects.push(obj);
      this.persistLayout();
    },
    addShape(kind) {
      if (kind !== "stage") {
        return;
      }
      this.layout.objects.push({
        id: makeLayoutObjectId(),
        kind: "stage",
        x: 220,
        y: 48,
        w: 220,
        h: 80,
        label: "Main stage",
      });
      this.persistLayout();
    },
    addWall(shape) {
      const isOval = shape === "oval";
      this.layout.objects.push({
        id: makeLayoutObjectId(),
        kind: "wall",
        shape: isOval ? "oval" : "rect",
        x: 220,
        y: 200,
        w: isOval ? 140 : 260,
        h: isOval ? 90 : 20,
        label: "Wall",
      });
      this.persistLayout();
    },
    clearLayout() {
      this.layout.objects = [];
      this.selectedObjectId = null;
      this.tableDrawerOpen = false;
      this.persistLayout();
    },
    assignAllGuestsToTables() {
      const tables = this.tables;
      if (!tables.length) {
        return;
      }
      for (const t of tables) {
        this.ensureSeatGuestIds(t);
        t.seatGuestIds = t.seatGuestIds.map(() => null);
      }
      let ti = 0;
      outer: for (const guest of this.guests) {
        let tries = 0;
        while (tries < tables.length) {
          const table = tables[ti % tables.length];
          ti += 1;
          tries += 1;
          this.ensureSeatGuestIds(table);
          const emptyIdx = table.seatGuestIds.findIndex(id => id == null);
          if (emptyIdx !== -1) {
            table.seatGuestIds[emptyIdx] = guest.id;
            continue outer;
          }
        }
        break;
      }
      this.persistLayout();
    },
    isPrimaryPointerButton(event) {
      return event.button === 0;
    },
    onObjectPointerDown(event, obj) {
      if (obj.kind !== "table" && obj.kind !== "stage" && obj.kind !== "wall") {
        return;
      }
      if (!this.isPrimaryPointerButton(event)) {
        return;
      }
      if (this.previewMode || !this.layoutEnabled) {
        if (obj.kind === "table") {
          this.selectedObjectId = obj.id;
          this.tableDrawerOpen = true;
        }
        return;
      }
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      this.selectedObjectId = obj.id;
      this.dragging = {
        pointerId: event.pointerId,
        objectId: obj.id,
        startX: event.clientX,
        startY: event.clientY,
        objectStartX: obj.x,
        objectStartY: obj.y,
        moved: false,
      };
      window.addEventListener("pointermove", this.onPointerMove);
      window.addEventListener("pointerup", this.onPointerUp);
    },
    startResize(event, objectId, direction) {
      if (!this.layoutEnabled || this.previewMode) {
        return;
      }
      const obj = this.layout.objects.find(item => item.id === objectId);
      if (!obj) {
        return;
      }
      this.selectedObjectId = objectId;
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      this.resizing = {
        pointerId: event.pointerId,
        objectId,
        direction,
        startX: event.clientX,
        startY: event.clientY,
        objectStartX: obj.x,
        objectStartY: obj.y,
        objectStartW: obj.w,
        objectStartH: obj.h,
      };
      window.addEventListener("pointermove", this.onPointerMove);
      window.addEventListener("pointerup", this.onPointerUp);
    },
    onPointerMove(event) {
      if (this.resizing && event.pointerId === this.resizing.pointerId) {
        const obj = this.layout.objects.find(item => item.id === this.resizing.objectId);
        if (!obj) {
          return;
        }
        const dx = event.clientX - this.resizing.startX;
        const dy = event.clientY - this.resizing.startY;
        const wallOval = obj.kind === "wall" && obj.shape === "oval";
        const minW = obj.kind === "wall" ? (wallOval ? 48 : 64) : 40;
        const minH = obj.kind === "wall" ? (wallOval ? 48 : 8) : 30;
        const dir = this.resizing.direction;
        let nextX = this.resizing.objectStartX;
        let nextY = this.resizing.objectStartY;
        let nextW = this.resizing.objectStartW;
        let nextH = this.resizing.objectStartH;

        if (dir.includes("e")) {
          nextW = Math.max(minW, this.resizing.objectStartW + dx);
        }
        if (dir.includes("s")) {
          nextH = Math.max(minH, this.resizing.objectStartH + dy);
        }
        if (dir.includes("w")) {
          nextW = Math.max(minW, this.resizing.objectStartW - dx);
          nextX = this.resizing.objectStartX + (this.resizing.objectStartW - nextW);
        }
        if (dir.includes("n")) {
          nextH = Math.max(minH, this.resizing.objectStartH - dy);
          nextY = this.resizing.objectStartY + (this.resizing.objectStartH - nextH);
        }

        obj.x = nextX;
        obj.y = nextY;
        obj.w = nextW;
        obj.h = nextH;
        return;
      }
      if (!this.dragging || event.pointerId !== this.dragging.pointerId) {
        return;
      }
      const dx = Math.abs(event.clientX - this.dragging.startX);
      const dy = Math.abs(event.clientY - this.dragging.startY);
      if (dx + dy > 6) {
        this.dragging.moved = true;
      }
      const obj = this.layout.objects.find(item => item.id === this.dragging.objectId);
      if (!obj) {
        return;
      }
      obj.x = this.dragging.objectStartX + (event.clientX - this.dragging.startX);
      obj.y = this.dragging.objectStartY + (event.clientY - this.dragging.startY);
    },
    onPointerUp(event) {
      if (this.resizing && event.pointerId === this.resizing.pointerId) {
        this.resizing = null;
      }

      let openTableDrawer = false;
      if (this.dragging && event.pointerId === this.dragging.pointerId) {
        if (!this.isPrimaryPointerButton(event)) {
          this.dragging = null;
        } else {
          const { objectId, moved } = this.dragging;
          const obj = this.layout.objects.find(item => item.id === objectId);
          if (!moved && obj?.kind === "table" && !this.contextMenuOpen) {
            openTableDrawer = true;
          }
          this.dragging = null;
        }
      }

      if (this.resizing || this.dragging) {
        return;
      }

      window.removeEventListener("pointermove", this.onPointerMove);
      window.removeEventListener("pointerup", this.onPointerUp);
      this.persistLayout();

      if (openTableDrawer) {
        this.tableDrawerOpen = true;
      }
    },
    persistLayout() {
      if (!this.layoutEnabled) {
        return;
      }
      for (const obj of this.layout.objects) {
        if (obj.kind === "table") {
          this.ensureSeatGuestIds(obj);
        }
      }
      localStorage.setItem(
        this.layoutStorageKey,
        JSON.stringify({
          objects: this.layout.objects,
          defaultTableSeats: this.defaultTableSeats,
        }),
      );
    },
    applyDefaultTableSeats(saved) {
      if (!saved || typeof saved !== "object") {
        return;
      }
      for (const shape of ["round", "rect"]) {
        const n = Number(saved[shape]);
        if (Number.isFinite(n)) {
          this.defaultTableSeats[shape] = Math.min(48, Math.max(1, n));
        }
      }
    },
    loadLayout() {
      if (!this.layoutEnabled) {
        this.layout = { objects: [] };
        return;
      }
      const raw = localStorage.getItem(this.layoutStorageKey);
      if (!raw) {
        this.layout = { objects: [] };
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        this.applyDefaultTableSeats(parsed?.defaultTableSeats);
        const objects = Array.isArray(parsed?.objects) ? parsed.objects : [];
        for (const obj of objects) {
          if (obj.kind === "wall" && obj.shape !== "oval") {
            obj.shape = "rect";
          }
          if (obj.kind !== "table") {
            continue;
          }
          const n = Math.min(48, Math.max(1, Number(obj.seats) || 8));
          obj.seats = n;
          if (!Array.isArray(obj.seatGuestIds)) {
            const legacy = Array.isArray(obj.guestIds) ? obj.guestIds : [];
            obj.seatGuestIds = Array.from({ length: n }, (_, i) => legacy[i] ?? null);
          }
          while (obj.seatGuestIds.length < n) {
            obj.seatGuestIds.push(null);
          }
          if (obj.seatGuestIds.length > n) {
            obj.seatGuestIds = obj.seatGuestIds.slice(0, n);
          }
          delete obj.guestIds;
        }
        this.layout = { objects };
      } catch {
        this.layout = { objects: [] };
      }
    },
    async loadGuests() {
      if (!this.layoutEnabled) {
        this.guests = [];
        return;
      }
      try {
        const { responses } = await fetchRsvpResponses(this.token);
        this.guests = responses;
      } catch (error) {
        console.error("Failed to load guests for seating layout", error);
        this.guests = [];
      }
    },
  },
};
</script>

<style scoped>
.seating-page {
  display: flex;
  align-items: stretch;
  width: calc(100% + 32px);
  margin: -16px;
  height: calc(100dvh - 60px);
  min-height: 520px;
  background: #1a141f;
}

.seating-page--preview .guest-panel {
  flex: 0 0 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}

.guest-panel {
  flex: 0 0 300px;
  width: 300px;
  background: #2d1a38;
  border-right: 1px solid rgba(184, 146, 42, 0.35);
  transition: flex-basis 0.2s ease, opacity 0.2s ease;
  z-index: 2;
}

.guest-panel-inner {
  padding: 20px 16px;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.panel-kicker {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.86);
  margin-bottom: 14px;
}

.guest-search {
  margin-top: -4px;
}

.guest-search :deep(.v-field) {
  background: rgba(0, 0, 0, 0.25) !important;
  border-radius: 8px !important;
  color: #fff;
  min-height: 32px !important;
  --v-field-padding-top: 0;
  --v-field-padding-bottom: 0;
}

.guest-search :deep(.v-field__input) {
  min-height: 32px !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  font-size: 13px;
}

.guest-search :deep(.v-field__prepend-inner) {
  padding-top: 0;
  align-self: center;
}

.guest-search :deep(input::placeholder) {
  color: rgba(255, 255, 255, 0.45);
}

.filter-tabs {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  margin-bottom: 12px;
}

.filter-tab {
  flex: 1;
  padding: 8px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: transparent;
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.filter-tab--active {
  border-color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.guest-list {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

.guest-list-empty {
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  padding: 12px 4px;
}

.guest-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-radius: 10px;
  margin-bottom: 4px;
  background: rgba(0, 0, 0, 0.12);
}

.guest-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #2d1a38;
}

.guest-meta {
  flex: 1;
  min-width: 0;
}

.guest-name {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.guest-sub {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  margin-top: 2px;
}

.status-pill {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 4px 8px;
  border-radius: 6px;
  white-space: nowrap;
}

.status-pill--seated {
  background: rgba(192, 132, 252, 0.35);
  color: #ede9fe;
}

.status-pill--open {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.72);
}

.canvas-region {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #1a141f;
}

.canvas-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.canvas-title {
  font-size: 1.35rem;
  font-weight: 600;
  color: #faf8f5;
  margin: 0;
}

.canvas-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.toolbar-btn {
  border-color: rgba(255, 255, 255, 0.35) !important;
  color: #faf8f5 !important;
}

.toolbar-btn--active {
  border-color: #b8922a !important;
  background: rgba(184, 146, 42, 0.15) !important;
}

.toolbar-icon {
  color: #faf8f5 !important;
}

.layout-canvas {
  position: relative;
  flex: 1;
  margin: 16px;
  border-radius: 14px;
  background-color: #f7f4ed;
  background-image:
    radial-gradient(circle, rgba(45, 26, 56, 0.12) 1px, transparent 1px);
  background-size: 20px 20px;
  overflow: auto;
  min-height: 480px;
}

.layout-canvas--no-edit .layout-object {
  cursor: default;
}

.canvas-objects {
  position: relative;
  min-height: 640px;
  min-width: 100%;
  padding-bottom: 80px;
}

.entrance-badge {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  background: #2d1a38;
  color: #fff;
  padding: 6px 22px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  pointer-events: none;
}

.layout-object {
  position: absolute;
  user-select: none;
  cursor: grab;
  border: 2px solid rgba(45, 26, 56, 0.45);
  background: rgba(255, 255, 255, 0.96);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 6px;
  box-sizing: border-box;
}

.layout-object--selected {
  box-shadow: 0 0 0 4px rgba(184, 146, 42, 0.35);
}

.layout-object--accent-a {
  border-color: #7c3aed !important;
}

.layout-object--accent-b {
  border-color: #b8922a !important;
}

.layout-object--round {
  border-radius: 999px;
}

.layout-object--rect,
.layout-object--stage {
  border-radius: 12px;
}

.layout-object--stage {
  background: rgba(184, 146, 42, 0.18);
  border-color: #b8922a;
}

.layout-object--wall {
  background: rgba(45, 26, 56, 0.12);
  border-color: rgba(45, 26, 56, 0.35);
}

.layout-object--wall-rect {
  border-radius: 6px;
}

.layout-object--wall-oval {
  border-radius: 50%;
}

.table-ring {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.seat-marker {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(45, 26, 56, 0.35);
}

.layout-object--rect .seat-marker {
  position: absolute;
}

.table-face {
  position: relative;
  z-index: 1;
}

.object-label {
  font-size: 12px;
  font-weight: 700;
  color: #2d1a38;
}

.object-subtitle {
  font-size: 11px;
  color: rgba(45, 26, 56, 0.65);
  margin-top: 2px;
}

.resize-handle {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 1px solid rgba(45, 26, 56, 0.45);
  background: #fff;
  opacity: 0;
  transition: opacity 120ms ease;
}

.layout-object:hover .resize-handle,
.layout-object--selected .resize-handle {
  opacity: 1;
}

.resize-handle--nw {
  left: -6px;
  top: -6px;
  cursor: nwse-resize;
}

.resize-handle--ne {
  right: -6px;
  top: -6px;
  cursor: nesw-resize;
}

.resize-handle--sw {
  left: -6px;
  bottom: -6px;
  cursor: nesw-resize;
}

.resize-handle--se {
  right: -6px;
  bottom: -6px;
  cursor: nwse-resize;
}

:deep(.table-seat-drawer) {
  z-index: 1200 !important;
}

:deep(.table-seat-drawer .v-navigation-drawer__content) {
  background: #2d1a38;
  color: #fff;
}

.drawer-body {
  padding: 20px 18px 28px;
}

.drawer-body--empty {
  padding: 32px 20px;
  font-size: 14px;
}

.drawer-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #fff;
}

.drawer-sub {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.72);
  margin-top: 6px;
}

.drawer-progress {
  height: 4px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 4px;
  margin-top: 12px;
  overflow: hidden;
}

.drawer-progress-fill {
  height: 100%;
  background: #b8922a;
  border-radius: 4px;
  transition: width 0.25s ease;
}

.drawer-section-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #b8922a;
  margin: 20px 0 8px;
}

.drawer-fields :deep(.v-field) {
  background: rgba(0, 0, 0, 0.2);
}

.drawer-fields :deep(.v-label) {
  color: rgba(255, 255, 255, 0.82);
}

.seat-list {
  background: transparent;
  padding: 0;
}

.seat-list-item {
  align-items: flex-start !important;
  padding: 12px 0 !important;
  flex-wrap: wrap;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.seat-slot-label {
  display: inline-block;
  min-width: 64px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
}

.seat-guest-select {
  flex: 1;
  max-width: 100%;
}

.seat-list-item :deep(.v-select .v-field) {
  background: rgba(0, 0, 0, 0.2);
}

.more-menu {
  min-width: 220px;
}
</style>
