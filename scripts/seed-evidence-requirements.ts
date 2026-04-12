import type Database from 'better-sqlite3';

export interface EvidenceRequirementSeed {
  regulation_id: string;
  topic: string;
  summary: string;
  required_documents: string[];
  procedure: string;
  article_refs?: string[];
}

export function seedEvidenceRequirements(db: Database.Database, entries: EvidenceRequirementSeed[]): void {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM evidence_requirements').run();
    const ins = db.prepare(
      `INSERT INTO evidence_requirements (regulation_id, topic, summary, required_documents, procedure, article_refs)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const e of entries) {
      ins.run(
        e.regulation_id,
        e.topic,
        e.summary,
        JSON.stringify(e.required_documents),
        e.procedure,
        e.article_refs ? JSON.stringify(e.article_refs) : null,
      );
    }
  });
  tx();
}
