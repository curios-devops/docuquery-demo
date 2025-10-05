import { faker } from '@faker-js/faker';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import OpenAI from 'openai';
import https from 'https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const OUTPUT_DIR = path.join(__dirname, 'data', 'cvs');
const NUM_CVS = 30;

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Progress tracking for CV generation
interface CVGenerationProgress {
  currentCV: number;
  totalCVs: number;
  stage: 'generating' | 'complete' | 'error';
  currentName?: string;
}

let cvGenerationProgress: CVGenerationProgress | null = null;

export function getCVGenerationProgress(): CVGenerationProgress | null {
  return cvGenerationProgress;
}

export function resetCVGenerationProgress() {
  cvGenerationProgress = null;
}

export function markCVGenerationComplete(count: number) {
  cvGenerationProgress = {
    currentCV: count,
    totalCVs: count,
    stage: 'complete'
  };
}

// Utility to clean the CV output directory
export function cleanCVDirectory() {
  if (fs.existsSync(OUTPUT_DIR)) {
    for (const file of fs.readdirSync(OUTPUT_DIR)) {
      fs.unlinkSync(path.join(OUTPUT_DIR, file));
    }
  }
}

interface CV {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  summary: string;
  skills: string[];
  experience: {
    company: string;
    position: string;
    duration: string;
    description: string;
  }[];
  education: {
    institution: string;
    degree: string;
    year: string;
  }[];
  profileImagePath?: string;
  gender: 'male' | 'female';
  age: number;
}

/**
 * Generate realistic CV text using OpenAI (professional summary, work descriptions)
 */
async function generateRealisticText(name: string, title: string, experiences: any[], education: any[]): Promise<{ summary: string; experienceDescriptions: string[]; educationText: string } | undefined> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn('Skipping AI text generation: OPENAI_API_KEY not set');
    return undefined;
  }

  try {
    const client = new OpenAI({ apiKey });
    
    const prompt = `Generate ultra-short, realistic CV text (max 20 words each):
1. Professional summary for ${name}, ${title}
2. Work description for ${experiences[0]?.position} at ${experiences[0]?.company}
3. Education note for ${education[0]?.degree}

Keep it professional, brief, and realistic. Return ONLY 3 lines, separated by newlines.`;

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 150
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return undefined;

    const lines = content.split('\n').filter(l => l.trim());
    return {
      summary: lines[0] || 'Experienced professional with expertise in the field.',
      experienceDescriptions: [lines[1] || 'Responsible for key projects and deliverables.'],
      educationText: lines[2] || 'Graduated with honors.'
    };
  } catch (error) {
    console.error(`Error generating text for ${name}:`, error);
    return undefined;
  }
}

/**
 * Generate a professional profile picture using DALL-E
 */
async function generateProfilePicture(name: string, gender: 'male' | 'female', age: number, title: string): Promise<string | undefined> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn('Skipping profile picture generation: OPENAI_API_KEY not set');
    return undefined;
  }

  try {
    const client = new OpenAI({ apiKey });
    
    const genderDesc = gender === 'male' ? 'man' : 'woman';
    const ageDesc = age < 30 ? 'young' : age < 45 ? 'middle-aged' : 'mature';
    
    const prompt = `Professional corporate headshot photo of a ${ageDesc} ${genderDesc} who works as a ${title}. Neutral background, business attire, facing camera, realistic photography, high quality, professional lighting.`;
    
    const response = await client.images.generate({
      model: 'dall-e-3',
      prompt,
      size: '1024x1024',
      quality: 'standard',
      n: 1,
    });

    const imageUrl = response.data?.[0]?.url;
    if (!imageUrl) return undefined;

    // Download image
    const imagePath = path.join(OUTPUT_DIR, `profile_${name.replace(/\s+/g, '_').toLowerCase()}.png`);
    
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(imagePath);
      https.get(imageUrl, (response) => {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve(imagePath);
        });
      }).on('error', (err) => {
        fs.unlink(imagePath, () => {});
        reject(err);
      });
    });
  } catch (error) {
    console.error(`Error generating profile picture for ${name}:`, error);
    return undefined;
  }
}

async function generateCV(): Promise<CV> {
  const gender = faker.helpers.arrayElement(['male', 'female'] as const);
  const firstName = faker.person.firstName(gender);
  const lastName = faker.person.lastName();
  const age = faker.number.int({ min: 25, max: 55 });
  const name = `${firstName} ${lastName}`;
  const title = faker.person.jobTitle();
  
  // Generate base experience and education data
  const experience = Array.from({ length: faker.number.int({ min: 2, max: 4 }) }, () => ({
    company: faker.company.name(),
    position: faker.person.jobTitle(),
    duration: `${faker.date.past({ years: 5 }).getFullYear()} - ${faker.date.recent().getFullYear()}`,
    description: 'Placeholder'
  }));

  const universities = [
    "Stanford University",
    "Harvard University",
    "Massachusetts Institute of Technology",
    "University of Oxford",
    "University of Cambridge",
    "Princeton University",
    "Yale University",
    "Columbia University",
    "University of California, Berkeley",
    "California Institute of Technology"
  ];

  const education = Array.from({ length: faker.number.int({ min: 1, max: 2 }) }, () => ({
    institution: faker.helpers.arrayElement(universities),
    degree: faker.helpers.arrayElement([
      'Bachelor of Science in Computer Science',
      'Master of Business Administration',
      'Bachelor of Engineering',
      'Master of Science in Data Science'
    ]),
    year: faker.date.past({ years: 10 }).getFullYear().toString()
  }));
  
  // Generate realistic text using OpenAI (one call per CV)
  const aiText = await generateRealisticText(name, title, experience, education);
  
  // Apply AI-generated text if available, otherwise use short placeholders
  const summary = aiText?.summary || 'Experienced professional with proven track record.';
  
  // Update experience descriptions with AI text
  experience.forEach((exp, idx) => {
    exp.description = aiText?.experienceDescriptions[idx] || 'Led key initiatives and projects.';
  });
  
  return {
    name,
    email: faker.internet.email({ firstName, lastName }),
    phone: faker.phone.number(),
    location: `${faker.location.city()}, ${faker.location.country()}`,
    title,
    summary,
    skills: Array.from({ length: faker.number.int({ min: 5, max: 10 }) }, () => 
      faker.helpers.arrayElement([
        'JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Node.js',
        'AWS', 'Docker', 'Kubernetes', 'SQL', 'MongoDB', 'Git',
        'Agile', 'Scrum', 'CI/CD', 'Machine Learning', 'Data Analysis',
        'Project Management', 'Team Leadership', 'Communication'
      ])
    ),
    experience,
    education,
    gender,
    age
  };
}

function createPDF(cv: CV, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const filePath = path.join(OUTPUT_DIR, filename);
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    // Add profile photo if available (top right corner)
    if (cv.profileImagePath && fs.existsSync(cv.profileImagePath)) {
      try {
        doc.image(cv.profileImagePath, 450, 50, { width: 100, height: 100, fit: [100, 100] });
      } catch (error) {
        console.error(`Error adding image to PDF: ${error}`);
      }
    }

    // Header - constrain width to avoid overlapping photo
    const headerWidth = 380; // Leave space for 100px photo + margin
    doc.fontSize(24).text(cv.name, { width: headerWidth, align: 'left' });
    doc.fontSize(12).text(cv.title, { width: headerWidth, align: 'left' });
    doc.moveDown(0.5);
    doc.fontSize(10)
      .text(`${cv.email} | ${cv.phone} | ${cv.location}`, { width: headerWidth, align: 'left' });
    
    // Add extra space after header to clear the photo area
    doc.moveDown(2);

    // Summary
    doc.fontSize(14).text('Professional Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).text(cv.summary);
    doc.moveDown(1);

    // Skills
    doc.fontSize(14).text('Skills', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).text(cv.skills.join(' • '));
    doc.moveDown(1);

    // Experience
    doc.fontSize(14).text('Work Experience', { underline: true });
    doc.moveDown(0.5);
    cv.experience.forEach((exp) => {
      doc.font('Helvetica-Bold').fontSize(12).text(`${exp.position} at ${exp.company}`);
      doc.font('Helvetica').fontSize(10).text(exp.duration);
      doc.fontSize(10).text(exp.description);
      doc.moveDown(0.5);
    });
    doc.moveDown(0.5);

    // Education
    doc.fontSize(14).text('Education', { underline: true });
    doc.moveDown(0.5);
    cv.education.forEach((edu) => {
      doc.fontSize(12).text(edu.degree);
      doc.fontSize(10).text(`${edu.institution}, ${edu.year}`);
      doc.moveDown(0.5);
    });

    doc.end();

    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

async function generateAllCVs(count: number = NUM_CVS, photoCount: number = 0) {
  const photoText = photoCount > 0 ? ` (first ${photoCount} with profile photos)` : '';
  console.log(`Generating ${count} CVs${photoText} with realistic AI-generated text...`);
  
  // Initialize progress tracking
  cvGenerationProgress = {
    currentCV: 0,
    totalCVs: count,
    stage: 'generating'
  };
  
  for (let i = 1; i <= count; i++) {
    const cv = await generateCV();
    
    // Update progress
    cvGenerationProgress = {
      currentCV: i,
      totalCVs: count,
      stage: 'generating',
      currentName: cv.name
    };
    
    // Only generate photos for the first N CVs
    if (i <= photoCount) {
      console.log(`Generating profile picture for ${cv.name} (${i}/${photoCount})...`);
      cv.profileImagePath = await generateProfilePicture(cv.name, cv.gender, cv.age, cv.title);
    }
    
    const filename = `cv_${i.toString().padStart(3, '0')}.pdf`;
    await createPDF(cv, filename);
    console.log(`Created: ${filename}`);
    
    // Cleanup photo file after PDF is created
    if (cv.profileImagePath && fs.existsSync(cv.profileImagePath)) {
      fs.unlinkSync(cv.profileImagePath);
    }
  }
  
  console.log(`\n✅ Successfully generated ${count} CVs${photoText} in ${OUTPUT_DIR}`);
}


export { generateAllCVs };
