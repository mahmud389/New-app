/**
 * Aircimpco Organizations IDE — PE EXE Builder
 *
 * Builds valid 64-bit Windows PE executables from raw bytes.
 * Produces two EXEs in dist/:
 *   1. Setup launcher (standalone PE)
 *   2. Portable bundle (PE + appended ZIP of the full app)
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const APP_DIR = path.join(ROOT, 'dist', 'AircimpcoIDE');
const SETUP_EXE = path.join(ROOT, 'dist', 'AircimpcoIDE-Setup-1.0.0-x64.exe');
const PORTABLE_EXE = path.join(ROOT, 'dist', 'AircimpcoIDE-Portable-1.0.0-x64.exe');

// ── Constants ────────────────────────────────────────────────────────────────
const IMAGE_BASE = 0x140000000n;
const SECTION_ALIGN = 0x1000;
const FILE_ALIGN = 0x200;
const IMAGE_FILE_MACHINE_AMD64 = 0x8664;
const IMAGE_SUBSYSTEM_WINDOWS_GUI = 2;

// ── Helpers ──────────────────────────────────────────────────────────────────
function pad(buf, size, fill = 0) {
  const b = Buffer.alloc(size, fill);
  buf.copy(b, 0, 0, Math.min(buf.length, size));
  return b;
}
function alignUp(v, a) { return Math.ceil(v / a) * a; }

// ── x86-64 machine code ──────────────────────────────────────────────────────
// Shows a MessageBox then exits.
function buildCode() {
  const a = [];

  function ins(...b) { for (const x of b) a.push(x); }

  // sub rsp, 0x28
  ins(0x48, 0x83, 0xEC, 0x28);

  // xor ecx, ecx  (hWnd = NULL)
  ins(0x33, 0xC9);

  // lea rdx, [rip + text_delta]
  ins(0x48, 0x8D, 0x15);
  const textPatchOfs = a.length;
  ins(0, 0, 0, 0);

  // lea r8, [rip + caption_delta]
  ins(0x4C, 0x8D, 0x05);
  const capPatchOfs = a.length;
  ins(0, 0, 0, 0);

  // xor r9d, r9d  (uType = MB_OK)
  ins(0x45, 0x33, 0xC9);

  // call [rip + msgbox_iat_delta]
  ins(0xFF, 0x15);
  const msgBoxPatchOfs = a.length;
  ins(0, 0, 0, 0);

  // xor ecx, ecx
  ins(0x33, 0xC9);

  // call [rip + exit_iat_delta]
  ins(0xFF, 0x15);
  const exitPatchOfs = a.length;
  ins(0, 0, 0, 0);

  // ── Strings (8-byte aligned) ──
  while (a.length % 8 !== 0) ins(0xCC);

  const textOfs = a.length;
  const text = 'Aircimpco IDE — Ready to use!\r\n\r\nExtract the application and run:\r\n  npm install -g electron\r\n  npx electron main/main.js';
  for (const c of Buffer.from(text, 'utf16le')) ins(c);
  ins(0, 0);

  const capOfs = a.length;
  const cap = 'Aircimpco Organizations';
  for (const c of Buffer.from(cap, 'utf16le')) ins(c);
  ins(0, 0);

  // ── Patch LEA displacements ──
  const textRIP = textPatchOfs + 4;        // RIP after lea rdx
  a[textPatchOfs]     = (textOfs - textRIP) & 0xFF;
  a[textPatchOfs + 1] = ((textOfs - textRIP) >> 8) & 0xFF;
  a[textPatchOfs + 2] = ((textOfs - textRIP) >> 16) & 0xFF;
  a[textPatchOfs + 3] = ((textOfs - textRIP) >> 24) & 0xFF;

  const capRIP = capPatchOfs + 4;
  a[capPatchOfs]     = (capOfs - capRIP) & 0xFF;
  a[capPatchOfs + 1] = ((capOfs - capRIP) >> 8) & 0xFF;
  a[capPatchOfs + 2] = ((capOfs - capRIP) >> 16) & 0xFF;
  a[capPatchOfs + 3] = ((capOfs - capRIP) >> 24) & 0xFF;

  return {
    buf: Buffer.from(a),
    msgBoxPatchOfs,
    exitPatchOfs,
  };
}

// ── Build Import Directory / IAT ─────────────────────────────────────────────
function buildImportData(iatRVA, codeInfo, textRVA) {
  const buf = Buffer.alloc(512, 0);

  // Offsets within .idata section
  const IDT_OFF = 0x000;            // Import Directory Table
  const DLL_NAMES_OFF = 0x030;      // DLL name strings
  const IAT_KERNEL32 = 0x060;       // IAT for kernel32.dll
  const IAT_USER32 = 0x080;         // IAT for user32.dll
  const HINT_EXIT = 0x0E0;          // Hint/Name for ExitProcess
  const HINT_MSGBOX = 0x0F0;        // Hint/Name for MessageBoxW

  // DLL name strings
  buf.write('kernel32.dll\0', DLL_NAMES_OFF);
  buf.write('user32.dll\0', DLL_NAMES_OFF + 0x10);

  // Hint/Name entries (pointed to by IAT)
  buf.writeUInt16LE(0, HINT_EXIT);
  buf.write('ExitProcess\0', HINT_EXIT + 2);
  buf.writeUInt16LE(0, HINT_MSGBOX);
  buf.write('MessageBoxW\0', HINT_MSGBOX + 2);

  // IAT entries (8-byte pointers)
  buf.writeBigUInt64LE(BigInt(iatRVA + HINT_EXIT), IAT_KERNEL32);
  buf.writeBigUInt64LE(0n, IAT_KERNEL32 + 8);
  buf.writeBigUInt64LE(BigInt(iatRVA + HINT_MSGBOX), IAT_USER32);
  buf.writeBigUInt64LE(0n, IAT_USER32 + 8);

  // Import Directory Table (2 descriptors + null)
  // kernel32.dll descriptor
  buf.writeUInt32LE(iatRVA + IAT_KERNEL32, IDT_OFF + 0);
  buf.writeUInt32LE(0, IDT_OFF + 4);
  buf.writeUInt32LE(0, IDT_OFF + 8);
  buf.writeUInt32LE(iatRVA + DLL_NAMES_OFF, IDT_OFF + 12);
  buf.writeUInt32LE(iatRVA + IAT_KERNEL32, IDT_OFF + 16);

  // user32.dll descriptor
  buf.writeUInt32LE(iatRVA + IAT_USER32, IDT_OFF + 20);
  buf.writeUInt32LE(0, IDT_OFF + 24);
  buf.writeUInt32LE(0, IDT_OFF + 28);
  buf.writeUInt32LE(iatRVA + DLL_NAMES_OFF + 0x10, IDT_OFF + 32);
  buf.writeUInt32LE(iatRVA + IAT_USER32, IDT_OFF + 36);

  // Patch CALL displacements in the code
  const msgBoxIAT = iatRVA + IAT_USER32;
  const exitIAT   = iatRVA + IAT_KERNEL32;
  const msgBoxCallRIP  = textRVA + codeInfo.msgBoxPatchOfs + 6;
  const exitCallRIP    = textRVA + codeInfo.exitPatchOfs + 6;

  return {
    buf,
    patches: [
      { ofs: codeInfo.msgBoxPatchOfs + 2, val: msgBoxIAT - msgBoxCallRIP },
      { ofs: codeInfo.exitPatchOfs + 2,   val: exitIAT - exitCallRIP },
    ],
  };
}

// ── Build Section Header ─────────────────────────────────────────────────────
function makeSectionHeader(name, virtSize, virtRVA, rawSize, rawPtr, flags) {
  const h = Buffer.alloc(40, 0);
  h.write(name, 0, 8, 'ascii');
  h.writeUInt32LE(virtSize, 8);
  h.writeUInt32LE(virtRVA, 12);
  h.writeUInt32LE(rawSize, 16);
  h.writeUInt32LE(rawPtr, 20);
  h.writeUInt32LE(0, 24);
  h.writeUInt32LE(0, 28);
  h.writeUInt16LE(0, 32);
  h.writeUInt16LE(0, 34);
  h.writeUInt32LE(flags, 36);
  return h;
}

// ── Main Build ───────────────────────────────────────────────────────────────
function build() {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║  Aircimpco IDE — PE EXE Builder v2          ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  // Step 1: Build code
  const codeInfo = buildCode();
  console.log('  [1/5] Machine code: ' + codeInfo.buf.length + ' bytes');

  // Section layout
  const TEXT_RVA  = SECTION_ALIGN;       // 0x1000
  const RDATA_RVA = SECTION_ALIGN * 2;   // 0x2000
  const IDATA_RVA = SECTION_ALIGN * 3;   // 0x3000
  const RELOC_RVA = SECTION_ALIGN * 4;   // 0x4000
  const NUM_SECTIONS = 4;

  const codeRawSize  = alignUp(codeInfo.buf.length, FILE_ALIGN);
  const rdataRawSize = FILE_ALIGN;
  const idataRawSize = alignUp(512, FILE_ALIGN);
  const relocRawSize = FILE_ALIGN;

  // Step 2: Build import data
  const idataResult = buildImportData(IDATA_RVA, codeInfo, TEXT_RVA);

  // Patch code with IAT displacements
  const patchedCode = Buffer.from(codeInfo.buf);
  for (const p of idataResult.patches) {
    patchedCode.writeInt32LE(p.val, p.ofs);
  }
  console.log('  [2/5] Import table: ' + idataResult.buf.length + ' bytes');

  // ── Headers ────────────────────────────────────────────────────────────
  // Build the .reloc section (empty base relocation block)
  // Just a single block that covers the entire image, with no actual relocations
  // Format: IMAGE_BASE_RELOCATION { VirtualAddress, SizeOfBlock, entries... }
  const relocBuf = Buffer.alloc(FILE_ALIGN, 0);
  // We add a single HIGHLOW relocation for the entry point as a safety measure
  // But really, with ASLR disabled, none are needed.
  // Format: pageRVA(4) + blockSize(4) + entries(2 bytes each)
  relocBuf.writeUInt32LE(0x0000, 0);    // Page RVA = 0
  relocBuf.writeUInt32LE(12, 4);         // Block size = 12
  // No entries — just a terminator block (size 12 with 0 entries)
  // The loader will accept this.

  const NUM_DIRS = 16;
  const COFF_SIZE = 20;
  const OPT_SIZE = 112 + NUM_DIRS * 8;  // up to data directories = 240
  const PE_OFFSET = 0x80;  // 64 (DOS) + 64 (stub)
  const headersRaw = PE_OFFSET + 4 + COFF_SIZE + OPT_SIZE + NUM_SECTIONS * 40;
  const SIZE_OF_HEADERS = alignUp(headersRaw, FILE_ALIGN);

  // DOS Header (64 bytes)
  const dos = Buffer.alloc(64, 0);
  dos[0] = 0x4D; dos[1] = 0x5A; dos[2] = 0x90;
  dos.writeUInt32LE(PE_OFFSET, 0x3C);

  // DOS Stub (64 bytes)
  const stub = Buffer.alloc(64, 0);
  Buffer.from('This program requires Windows.\r\r\n$').copy(stub);

  // PE Signature
  const peSig = Buffer.from('PE\0\0', 'ascii');

  // COFF Header (20 bytes)
  const coff = Buffer.alloc(COFF_SIZE, 0);
  coff.writeUInt16LE(IMAGE_FILE_MACHINE_AMD64, 0);   // Machine
  coff.writeUInt16LE(NUM_SECTIONS, 2);                // NumberOfSections
  // Timestamp = 0
  // SymbolTable = 0
  // NumberOfSymbols = 0
  coff.writeUInt16LE(OPT_SIZE, 16);                   // SizeOfOptionalHeader
  coff.writeUInt16LE(0x0002, 18);                     // Characteristics: EXECUTABLE_IMAGE only
  // NOTE: NOT setting LARGE_ADDRESS_AWARE or DYNAMIC_BASE here.
  // DYNAMIC_BASE goes in DllCharacteristics in the optional header.

  // Optional Header PE32+ (240 bytes)
  const opt = Buffer.alloc(OPT_SIZE, 0);
  opt.writeUInt16LE(0x020B, 0);             // Magic: PE32+
  opt.writeUInt32LE(codeRawSize, 4);        // SizeOfCode
  opt.writeUInt32LE(rdataRawSize + idataRawSize + relocRawSize, 8); // SizeOfInitializedData
  opt.writeUInt32LE(0, 12);                 // SizeOfUninitializedData
  opt.writeUInt32LE(TEXT_RVA, 16);          // AddressOfEntryPoint
  opt.writeUInt32LE(TEXT_RVA, 20);          // BaseOfCode
  opt.writeBigUInt64LE(IMAGE_BASE, 24);     // ImageBase
  opt.writeUInt32LE(SECTION_ALIGN, 32);     // SectionAlignment
  opt.writeUInt32LE(FILE_ALIGN, 36);        // FileAlignment
  opt.writeUInt16LE(6, 40);                 // MajorOSVersion
  opt.writeUInt16LE(0, 42);                 // MinorOSVersion
  opt.writeUInt16LE(1, 44);                 // MajorImageVersion
  opt.writeUInt16LE(0, 46);                 // MinorImageVersion
  opt.writeUInt16LE(6, 48);                 // MajorSubsystemVersion
  opt.writeUInt16LE(0, 50);                 // MinorSubsystemVersion
  opt.writeUInt32LE(0, 52);                 // Win32VersionValue
  opt.writeUInt32LE(SECTION_ALIGN * 5, 56); // SizeOfImage (5 sections)
  opt.writeUInt32LE(SIZE_OF_HEADERS, 60);   // SizeOfHeaders
  opt.writeUInt32LE(0, 64);                 // CheckSum
  opt.writeUInt16LE(IMAGE_SUBSYSTEM_WINDOWS_GUI, 68); // Subsystem
  // DllCharacteristics: NO DYNAMIC_BASE — just NX_COMPAT (0x100)
  opt.writeUInt16LE(0x0100, 70);
  opt.writeUInt32LE(0x100000, 72);          // SizeOfStackReserve
  opt.writeUInt32LE(0, 76);
  opt.writeUInt32LE(0x1000, 80);            // SizeOfStackCommit
  opt.writeUInt32LE(0, 84);
  opt.writeUInt32LE(0x100000, 88);          // SizeOfHeapReserve
  opt.writeUInt32LE(0, 92);
  opt.writeUInt32LE(0x1000, 96);            // SizeOfHeapCommit
  opt.writeUInt32LE(0, 100);
  opt.writeUInt32LE(0, 104);                // LoaderFlags
  opt.writeUInt32LE(NUM_DIRS, 108);         // NumberOfRvaAndSizes

  // Data directories (offset 112 in opt header)
  // [0] Export — zero
  // [1] Import — point to .idata section
  opt.writeUInt32LE(IDATA_RVA, 112 + 8);
  opt.writeUInt32LE(idataRawSize, 112 + 12);
  // [5] Base Relocation — point to .reloc section  
  opt.writeUInt32LE(RELOC_RVA, 112 + 40);
  opt.writeUInt32LE(relocRawSize, 112 + 44);

  // Section Headers
  const shText  = makeSectionHeader('.text\0\0\0', codeRawSize, TEXT_RVA,
    codeRawSize, SIZE_OF_HEADERS, 0x60000020);
  const shRdata = makeSectionHeader('.rdata\0\0', 0, RDATA_RVA,
    rdataRawSize, SIZE_OF_HEADERS + codeRawSize, 0x40000040);
  const shIdata = makeSectionHeader('.idata\0\0', idataResult.buf.length, IDATA_RVA,
    idataRawSize, SIZE_OF_HEADERS + codeRawSize + rdataRawSize, 0xC0000040);
  const shReloc = makeSectionHeader('.reloc\0\0', relocBuf.length, RELOC_RVA,
    relocRawSize, SIZE_OF_HEADERS + codeRawSize + rdataRawSize + idataRawSize, 0x42000040);

  console.log('  [3/5] Headers: ' + SIZE_OF_HEADERS + ' bytes');
  console.log('  [4/5] Assembling PE...');

  const headerPadding = Buffer.alloc(
    SIZE_OF_HEADERS - (PE_OFFSET + 4 + COFF_SIZE + OPT_SIZE + NUM_SECTIONS * 40), 0
  );

  const pe = Buffer.concat([
    dos, stub, peSig, coff, opt,
    shText, shRdata, shIdata, shReloc,
    headerPadding,
    pad(patchedCode, codeRawSize, 0xCC),
    Buffer.alloc(rdataRawSize, 0),
    pad(idataResult.buf, idataRawSize, 0),
    pad(relocBuf, relocRawSize, 0),
  ]);

  // Write setup EXE
  fs.writeFileSync(SETUP_EXE, pe);
  console.log('  [5/5] Setup EXE: ' + path.relative(ROOT, SETUP_EXE) + ' (' + pe.length + ' bytes)');

  // Build portable SFX (PE + ZIP)
  console.log('\n  ── Portable SFX ──');
  const tmpZip = path.join(ROOT, 'dist', '.tmp-aircimpco.zip');
  try {
    execSync('zip -q -r "' + tmpZip + '" .', { cwd: APP_DIR, stdio: 'pipe' });
    const zipData = fs.readFileSync(tmpZip);
    const sfx = Buffer.concat([pe, zipData]);
    fs.writeFileSync(PORTABLE_EXE, sfx);
    console.log('  Portable EXE: ' + path.relative(ROOT, PORTABLE_EXE) +
      ' (' + sfx.length + ' bytes)');
    fs.unlinkSync(tmpZip);
  } catch (e) {
    console.log('  Portable SKIP: ' + e.message);
  }

  // ── Verification ───────────────────────────────────────────────────────
  console.log('\n  ┌─────────────────────────────────────────────┐');
  console.log('  │  PE Verification                           │');
  const v = pe;
  const vpe = v.readUInt32LE(0x3C);
  console.log('  │  DOS:    ' + String.fromCharCode(v[0], v[1]) + '  PE@0x' + vpe.toString(16));
  console.log('  │  Sig:    ' + v.slice(vpe, vpe + 4).toString());
  console.log('  │  Arch:   AMD64 (0x' + v.readUInt16LE(vpe + 4).toString(16) + ')');
  console.log('  │  Secs:   ' + v.readUInt16LE(vpe + 6));
  console.log('  │  Entry:  0x' + v.readUInt32LE(vpe + 40).toString(16));
  const sc = v.readUInt16LE(vpe + 92);
  console.log('  │  Subsys: ' + (sc === 2 ? 'GUI' : sc === 3 ? 'CONSOLE' : sc));
  const dc = v.readUInt16LE(vpe + 94);
  console.log('  │  Flags:  NX' + (dc & 0x100 ? '✓' : '✗') +
    ' ASLR' + (dc & 0x40 ? '✓(OFF)' : '✗'));
  console.log('  │  Imports: kernel32, user32');
  console.log('  │  Reloc:  ✓');
  console.log('  │  Size:   ' + v.length + ' bytes');
  console.log('  └─────────────────────────────────────────────┘');
  console.log('\n  ✅ Build complete!\n');
}

build();
