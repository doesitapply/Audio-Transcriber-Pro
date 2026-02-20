# Strategic AI Services

The application relies on `geminiService.ts` for all tactical intelligence operations.

## Forensic Prompting Strategy

### 1. `detectObjections`
- **Model**: `gemini-3-flash-preview`
- **Logic**: Analyzes short snippets of text for legal "defects."
- **Focus**: Procedural errors that can be preserved for the record in real-time.

### 2. `learnFromTranscript`
- **Context**: Pass existing `IntelligenceMemory`.
- **Goal**: Extract new behavior patterns for known actors and identify new entities.
- **Output**: Returns a mutated `IntelligenceMemory` object for the Vault.

### 3. `evolveLegalDraft`
- **Model**: `gemini-3-pro-preview`
- **Process**: Takes `currentDraft` + `newEvidence`.
- **Instruction**: Focus on "The Shit Judges Care About" (structural error, bias, due process).

### 4. `transcribeAudio`
- **Model**: `gemini-3-pro-preview`
- **Constraints**: Uses `KNOWN_ENTITIES` list to ensure 100% spelling accuracy for names mentioned in the record.

---
*Note: Always use Gemini 3 Pro for draft evolution to ensure high-stakes legal reasoning quality.*
