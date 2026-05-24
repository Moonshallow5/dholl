import crypto from "crypto";
import "dotenv/config";
import pool from "../app/database/client.js";
import { patchQuestionRows } from "../app/service/rsvp/rsvpQuestionService.js";

const idRootAtt = crypto.randomUUID();
const idFollowAccept = crypto.randomUUID();
const idRootPara = crypto.randomUUID();

const sampleRows = [
  {
    id: idRootAtt,
    couple_id: 1,
    parent_id: null,
    branch_kind: "root",
    position: 0,
    title: "Will you be able to join us at our wedding?",
    type: "attendance",
    settings_json: {
      accept_label: "Joyfully Accept",
      decline_label: "Regretfully Decline",
    },
    is_required: false,
  },
  {
    id: idFollowAccept,
    couple_id: 1,
    parent_id: idRootAtt,
    branch_kind: "accept",
    position: 0,
    title: "Any dietary restrictions we should know about?",
    type: "paragraph",
    settings_json: { attendance_branch: "accept" },
    is_required: false,
  },
  {
    id: idRootPara,
    couple_id: 1,
    parent_id: null,
    branch_kind: "root",
    position: 1,
    title: "Leave a message for the couple",
    type: "paragraph",
    settings_json: {},
    is_required: false,
  },
];

const rows = await patchQuestionRows(pool, 1, {
  inserts: sampleRows,
  updates: [],
  deletes: [],
});
console.log("Seeded couple_id=1, row count:", rows.length);
await pool.end();
