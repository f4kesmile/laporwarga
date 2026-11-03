/**
 * Kecilkan foto dari kamera HP (biasanya 3-8 MB) supaya muat di batas unggah tanpa merepotkan pengguna.
 * Hasilnya JPEG; berkas yang sudah cukup kecil dikembalikan apa adanya.
 */
export async function shrinkImage(file: File, maxBytes: number): Promise<File> {
    if (file.size <= maxBytes * 0.9) return file;

    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    for (const quality of [0.85, 0.72, 0.6]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= maxBytes) {
            return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
        }
    }

    return file;
}
