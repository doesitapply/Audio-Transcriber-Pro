# Forensic Component Registry

Detailed API breakdown for the Appellate AI UI layer.

### `ObjectionToast.tsx`
- **Purpose**: Real-time legal alert notification.
- **Severity States**: `low` (Blue), `med` (Amber), `high` (Danger/Red).
- **Animation**: Features a "Neural Slide" entrance and timed exit.

### `ExportModal.tsx`
- **Purpose**: Compilation of the Forensic Evidence Packet.
- **Output Types**:
    - **Markdown**: Optimized for legal research tools.
    - **JSON**: Structured data for machine-readable archives.
    - **Print/PDF**: Formatted specifically for courtroom exhibits.

### `DraftingTable.tsx`
- **Purpose**: The "Mission Control" for motion drafting.
- **Features**: Evidence Palette (Clip list) and the Evolution TextArea.
- **Logic**: Handles "Injection" of verbatim evidence into the research draft.

### `MemoryVault.tsx`
- **Purpose**: Judicial profiling explorer.
- **Metrics**: Visualizes "Reputation Integrity" scores and lists behavior patterns extracted by AI.

### `TranscriptionDisplay.tsx`
- **Tabs**:
    - `record`: The verbatim diarized transcript.
    - `brief`: Strategic summary.
    - `audit`: Deep risk/bias analysis.
    - `chat`: Direct AI consultation panel.

---
*Component Guidelines: Use 'glass-card' for secondary containers and 'glass-panel' for primary content.*
