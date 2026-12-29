import { v2 as cloudinary } from 'cloudinary';

const configure = () =>
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

// "authenticated" files cannot be opened without a signature made with our secret.
export const storage = {
  put(buffer) {
    configure();
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { type: 'authenticated', resource_type: 'image', folder: 'finu' },
          (err, result) => (err ? reject(new Error(err.message)) : resolve(result.public_id)),
        )
        .end(buffer);
    });
  },
  async get(id, format) {
    configure();
    const url = cloudinary.utils.private_download_url(id, format, {
      type: 'authenticated',
      resource_type: 'image',
      expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`File storage returned ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  },
};
