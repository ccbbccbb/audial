/**
 * MIDI Converter - Converts Strudel patterns to MIDI files
 */

import MidiWriter from 'midi-writer-js';

export interface MidiNote {
  pitch: number | string;  // MIDI note number or note name (e.g., "C4")
  startTime: number;       // Start time in beats
  duration: number;        // Duration in beats
  velocity: number;        // 0-127
  channel?: number;        // MIDI channel (1-16)
}

export interface MidiTrackData {
  name: string;
  notes: MidiNote[];
  instrument?: number;     // GM program number (0-127)
}

export interface MidiExportOptions {
  bpm: number;
  timeSignature?: [number, number];  // [numerator, denominator]
  tracks: MidiTrackData[];
}

/**
 * Note name to MIDI number mapping
 */
const NOTE_NAMES: Record<string, number> = {
  'c': 0, 'c#': 1, 'db': 1,
  'd': 2, 'd#': 3, 'eb': 3,
  'e': 4, 'fb': 4, 'e#': 5,
  'f': 5, 'f#': 6, 'gb': 6,
  'g': 7, 'g#': 8, 'ab': 8,
  'a': 9, 'a#': 10, 'bb': 10,
  'b': 11, 'cb': 11, 'b#': 0,
};

/**
 * Convert note name to MIDI number
 */
export function noteNameToMidi(noteName: string): number {
  const match = noteName.toLowerCase().match(/^([a-g][#b]?)(-?\d+)$/);
  if (!match) {
    throw new Error(`Invalid note name: ${noteName}`);
  }

  const [, name, octaveStr] = match;
  const octave = parseInt(octaveStr);
  const semitone = NOTE_NAMES[name];

  if (semitone === undefined) {
    throw new Error(`Invalid note name: ${noteName}`);
  }

  // MIDI note 60 = C4
  return (octave + 1) * 12 + semitone;
}

/**
 * Convert MIDI number to note name
 */
export function midiToNoteName(midiNote: number): string {
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = noteNames[midiNote % 12];
  return `${noteName}${octave}`;
}

/**
 * Convert pitch to MIDI number
 */
function pitchToMidi(pitch: number | string): number {
  if (typeof pitch === 'number') {
    return Math.round(pitch);
  }
  return noteNameToMidi(pitch);
}

/**
 * Create MIDI file from tracks
 */
export function createMidiFile(options: MidiExportOptions): Blob {
  const { bpm, timeSignature = [4, 4], tracks: trackDataList } = options;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const midiTracks: any[] = [];

  for (const trackData of trackDataList) {
    const track = new MidiWriter.Track();

    // Set track name
    track.addEvent(new MidiWriter.ProgramChangeEvent({ instrument: trackData.instrument || 0 }));

    // Set tempo (only on first track)
    if (midiTracks.length === 0) {
      track.setTempo(bpm);
      track.setTimeSignature(timeSignature[0], timeSignature[1], 24, 8);
    }

    // Add notes
    for (const note of trackData.notes) {
      const midiPitch = pitchToMidi(note.pitch);
      const startTick = Math.round(note.startTime * 128); // 128 ticks per beat
      const durationTicks = Math.round(note.duration * 128);

      track.addEvent(
        new MidiWriter.NoteEvent({
          pitch: midiToNoteName(midiPitch),
          duration: `T${durationTicks}`,
          startTick,
          velocity: Math.round(note.velocity),
          channel: note.channel || 1,
        })
      );
    }

    midiTracks.push(track);
  }

  const write = new MidiWriter.Writer(midiTracks);
  const midiData = write.buildFile();

  return new Blob([new Uint8Array(midiData)], { type: 'audio/midi' });
}

/**
 * Parse simple Strudel pattern to extract notes
 * This is a simplified parser - full Strudel patterns are complex
 */
export function parseStrudelNotes(
  code: string,
  bpm: number,
  durationBars: number
): MidiNote[] {
  const notes: MidiNote[] = [];

  // Extract note patterns from simple expressions like note("c3 d3 e3")
  const notePatternMatch = code.match(/note\s*\(\s*["']([^"']+)["']\s*\)/);
  if (!notePatternMatch) return notes;

  const pattern = notePatternMatch[1];
  const noteNames = pattern.split(/\s+/).filter(Boolean);

  if (noteNames.length === 0) return notes;

  // Calculate timing
  const beatsPerBar = 4;
  const totalBeats = durationBars * beatsPerBar;
  const noteDuration = totalBeats / noteNames.length;

  // Generate notes
  for (let bar = 0; bar < durationBars; bar++) {
    for (let i = 0; i < noteNames.length; i++) {
      const noteName = noteNames[i];
      if (noteName === '~' || noteName === '-') continue; // Rest

      try {
        const midiNote = noteNameToMidi(noteName);
        notes.push({
          pitch: midiNote,
          startTime: bar * beatsPerBar + (i * noteDuration) % beatsPerBar,
          duration: noteDuration * 0.9, // Slightly shorter for articulation
          velocity: 100,
        });
      } catch {
        // Skip invalid notes
        console.warn(`Skipping invalid note: ${noteName}`);
      }
    }
  }

  return notes;
}

/**
 * Export Strudel code to MIDI file
 */
export function exportStrudelToMidi(
  trackCodes: Array<{ name: string; code: string }>,
  bpm: number,
  durationBars: number
): Blob {
  const tracks: MidiTrackData[] = trackCodes.map((track, index) => ({
    name: track.name,
    notes: parseStrudelNotes(track.code, bpm, durationBars),
    instrument: index === 0 ? 0 : index + 24, // Piano for first, different instruments for others
  }));

  return createMidiFile({
    bpm,
    tracks,
  });
}

/**
 * Download MIDI file
 */
export function downloadMidi(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.mid') ? filename : `${filename}.mid`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
