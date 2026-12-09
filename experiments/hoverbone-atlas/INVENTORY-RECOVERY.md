# CONTINUUM 013 / INVENTORY RECOVERY

## Disposition
Recovered existing BoneHub VHF assets, not newly sourced meshes. The playable CRANIAL GATE remains at 61 source structures. The recovered inventory is available for subsequent territory integration, not yet admitted into HOVER BONE's runtime.

- Original source branch: feat/unity-world, commit 20f471860199cbde10821b4caac5ee809671dbe2.
- Recovery commit: aa12e3119977db5124c486820af224e87f40a25b.
- Specimen: BoneHub/visible-human-3d-models CT/Mesh/02_Female, revision 53bd62452ae3fc34ba0fa6188517cd8ca9bf4a10; CC BY 4.0. Attribution and citations remain in source manifests.
- Restored 82 new-to-HOVER-BONE mesh blobs under assets/atlas/vhf/unity/v1/ and four exact historical metadata files (manifest, qualification, registration metadata, source inventory).
- All 143 geometry paths verified against original Git blob SHAs and file lengths, with no mismatches. The 61 shared AXIS entries match expanded manifest geometry SHA-256, source SHA-256, bounds, triangle count and bytes. No binary download or fresh rehash was performed in this recovery; original qualification documented independent byte inspection.
- 61 original meshes: 4,416,584 triangles, 79,541,880 bytes.
- 82 recovered meshes: 1,653,816 triangles, 29,830,096 bytes.
- 143 total source labels: 6,070,400 triangles, 109,371,976 bytes. Grouped phalange labels and missing elements mean this is not a complete 206-bone skeleton.

## Recovered territory candidates

| Candidate | Additional source meshes | Bytes |
| --- | ---: | ---: |
| Arms / bilateral humeri, radii, ulnae | 6 | 7,176,112 |
| Lower legs / bilateral tibiae, fibulae, patellae | 6 | 8,846,444 |
| Hands / carpals, metacarpals, grouped phalanges | 36 | 5,050,128 |
| Feet / tarsals, metatarsals, grouped phalanges | 34 | 8,757,412 |

## Runtime admission contract
Use one pinned UNITY manifest SHA-256 e8c22674b3f29c3db3671632cb4ba0ccfcf7168a319dc9f77fb3c3773f09273f. Reused entries resolve from axis/v1; new entries from unity/v1. Validate both manifests and every selected asset's hash, size, ID, triangle count and decoded source bounds. Preserve the existing source transform and common territory origin; no independent bone normalization, no Denver fusion, no dental fusion. Keep old AXIS loader/archive provenance unchanged for legacy territories. Build an explicit provider for expanded inventory before enabling additional rides. Keep CAMERA CANON and contact solver unchanged. Qualify representative spawns and cross-bone transfers before calling a route traversable.

Prior UNITY runtime performance was not qualified. Do not eagerly load the whole 109 MB catalog on iPhone as the next default; add focused regional parks and qualify memory, load and riding performance before full-world promotion. Recovery introduces no new service or acquisition costs and makes no production changes.
