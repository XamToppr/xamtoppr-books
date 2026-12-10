import { randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import ExcelJS from 'exceljs';
import { createClient } from '@sanity/client';

const PROJECT_ID = 'rkev3aui';
const DATASET = 'production';
const API_VERSION = '2024-01-01';
const VIDEO_TYPES = new Set(['longFormat', 'shortReel']);
const STATUSES = new Set(['Active', 'Inactive']);
const OPTIONAL_FIELDS = new Set([
  'classId',
  'serialNumber',
  'slug',
  'teacherName',
  'imageR2Url',
  'platform',
  'module',
  'topic',
  'subTopic',
  'videoType',
  'duration',
  'mappedBook',
  'status'
]);

const LOOKUP_QUERY = `{
  "tracks": *[_type == "track" && isActive == true]{_id, title, name, "slug": slug.current},
  "platforms": *[_type == "platform" && isActive == true]{_id, title, name, "slug": slug.current},
  "subjects": *[_type == "subject" && isActive == true]{_id, title, name, "slug": slug.current},
  "modules": *[_type == "module" && isActive == true]{_id, title, name, "slug": slug.current, "subjectId": subject._ref},
  "topics": *[_type == "topic" && isActive == true]{_id, title, name, "slug": slug.current, "moduleId": module._ref},
  "subTopics": *[_type == "subTopic" && isActive == true]{_id, title, name, "slug": slug.current},
  "books": *[_type == "book"]{_id, title, name, "slug": slug.current},
  "packs": *[_type == "videoCoursePack"]{
    _id, _rev, title, name, "slug": slug.current,
    "trackIds": tracks[]._ref,
    "platformIds": platforms[]._ref,
    "subjectIds": subjects[]._ref,
    "classes": classes[]{_key, _ref}
  },
  "draftPacks": *[_type == "videoCoursePack" && _id in path("drafts.**")]{
    _id, _rev, "classes": classes[]{_key, _ref}
  },
  "classes": *[_type == "onlineClass"]{
    _id, _rev, classId, videoLink, slug,
    "trackId": track._ref,
    "platformId": platform._ref,
    "subjectId": subject._ref,
    "moduleId": module._ref,
    "topicId": topic._ref,
    "subTopicId": subTopic._ref
  }
}`;

const FIELD_ALIASES = new Map([
  ['classtitle', 'title'],
  ['videourl', 'videoLink'],
  ['videolink', 'videoLink'],
  ['youtubeurl', 'videoLink'],
  ['youtubelink', 'videoLink'],
  ['coursepack', 'coursePack'],
  ['pack', 'coursePack'],
  ['teacher', 'teacherName'],
  ['teachername', 'teacherName'],
  ['classid', 'classId'],
  ['serialnumber', 'serialNumber'],
  ['serialno', 'serialNumber'],
  ['sno', 'serialNumber'],
  ['sequence', 'serialNumber'],
  ['videotype', 'videoType'],
  ['imager2url', 'imageR2Url'],
  ['imageurl', 'imageR2Url'],
  ['mappedbook', 'mappedBook'],
  ['book', 'mappedBook'],
  ['trackname', 'track'],
  ['platformname', 'platform'],
  ['subjectname', 'subject'],
  ['modulename', 'module'],
  ['topicname', 'topic'],
  ['subtopicname', 'subTopic']
]);

function showHelp() {
  console.log(`Import video rows as Sanity onlineClass documents and attach them to course packs.

Usage:
  node --env-file=.env .\\scripts\\bulk-import-videos.mjs <file.csv|file.xlsx> [--dry-run|--apply]

Dry-run is the default and performs Sanity reads only. --apply requires
SANITY_API_WRITE_TOKEN, SANITY_WRITE_TOKEN, or VITE_SANITY_API_WRITE_TOKEN.

Required columns: title, videoLink, track, subject, coursePack.
Optional reference columns: platform, module, topic, subTopic. Blank platform creates
one class for the row; supplied platform values accept pipe-separated entries.
coursePack also accepts pipe-separated values. Other optional columns:
classId, slug, teacherName, imageR2Url, videoType, duration, mappedBook, status.

Because onlineClass has one platform reference, a row selecting multiple
platforms creates one class per platform and routes each class to compatible packs.
If classId is supplied, use one platform in that row.`);
}

function parseArguments(args) {
  let filePath;
  let mode = 'dry-run';
  let modeWasSelected = false;

  for (const arg of args) {
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--apply' || arg === '--dry-run') {
      const requestedMode = arg === '--apply' ? 'apply' : 'dry-run';
      if (modeWasSelected && mode !== requestedMode) {
        throw new Error('Choose only one of --apply or --dry-run.');
      }
      mode = requestedMode;
      modeWasSelected = true;
      continue;
    }
    if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    if (filePath) throw new Error('Provide exactly one input file.');
    filePath = arg;
  }

  if (!filePath) throw new Error('An input .xlsx or .csv file is required.');
  return { filePath: resolve(filePath), mode };
}

function normalizeHeader(value) {
  return String(value ?? '').replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function canonicalHeader(value) {
  const normalized = normalizeHeader(value);
  return FIELD_ALIASES.get(normalized) || normalized;
}

function normalizeCellValue(field, value) {
  const text = String(value ?? '').trim();
  return OPTIONAL_FIELDS.has(field) && /^(?:na|n\/a)$/i.test(text) ? '' : text;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let closedQuote = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        cell += character;
      }
      continue;
    }

    if (closedQuote && character !== ',' && character !== '\r' && character !== '\n' && !/\s/.test(character)) {
      throw new Error('CSV contains unexpected characters after a closing quote.');
    }
    if (character === '"' && cell.length === 0 && !closedQuote) {
      quoted = true;
    } else if (character === ',' || character === '\r' || character === '\n') {
      row.push(cell);
      cell = '';
      closedQuote = false;
      if (character !== ',') {
        if (character === '\r' && text[index + 1] === '\n') index += 1;
        rows.push(row);
        row = [];
      }
    } else if (!closedQuote) {
      cell += character;
    }
  }

  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  if (cell.length > 0 || row.length > 0 || closedQuote) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function cellToString(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    if (typeof value.hyperlink === 'string') return value.hyperlink.trim();
    if (typeof value.text === 'string') return value.text.trim();
    if (Array.isArray(value.richText)) {
      return value.richText.map((item) => item.text || '').join('').trim();
    }
    if (Object.hasOwn(value, 'result')) return cellToString(value.result);
  }
  throw new Error('Workbook contains a cell value that cannot be read as text.');
}

function trailingVideoNumber(title) {
  const match = String(title || '').match(/-\s*Video\s+(\d+)\s*$/i);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

function compareNumbers(first, second) {
  if (first === second) return 0;
  return first < second ? -1 : 1;
}

function compareSpreadsheetRows(first, second) {
  const firstSerial = String(first.values.serialNumber ?? '').trim()
    ? Number(first.values.serialNumber)
    : Number.NaN;
  const secondSerial = String(second.values.serialNumber ?? '').trim()
    ? Number(second.values.serialNumber)
    : Number.NaN;
  const serialOrder = compareNumbers(
    Number.isFinite(firstSerial) ? firstSerial : Number.POSITIVE_INFINITY,
    Number.isFinite(secondSerial) ? secondSerial : Number.POSITIVE_INFINITY
  );
  if (serialOrder !== 0) return serialOrder;

  const titleOrder = compareNumbers(
    trailingVideoNumber(first.values.title),
    trailingVideoNumber(second.values.title)
  );
  return titleOrder || first.rowNumber - second.rowNumber;
}

async function readSpreadsheet(filePath) {
  const extension = extname(filePath).toLowerCase();
  let rawRows;

  if (extension === '.csv') {
    rawRows = parseCsv(await readFile(filePath, 'utf8'));
  } else if (extension === '.xlsx') {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) throw new Error('Workbook has no worksheets.');
    rawRows = [];
    worksheet.eachRow({ includeEmpty: false }, (row) => {
      rawRows.push(Array.from({ length: worksheet.columnCount }, (_, index) => (
        cellToString(row.getCell(index + 1).value)
      )));
    });
  } else {
    throw new Error('Input file must have a .xlsx or .csv extension.');
  }

  const nonEmptyRows = rawRows.filter((row) => row.some((value) => String(value ?? '').trim()));
  if (nonEmptyRows.length < 2) throw new Error('Input file must contain a header row and at least one data row.');

  const headers = nonEmptyRows[0].map(canonicalHeader);
  if (headers.some((header) => !header)) throw new Error('Header row contains an empty column name.');
  if (new Set(headers).size !== headers.length) throw new Error('Header row contains duplicate column names.');

  const rows = nonEmptyRows.slice(1).map((cells, index) => {
    if (cells.length > headers.length && cells.slice(headers.length).some((cell) => String(cell ?? '').trim())) {
      throw new Error(`Input row ${index + 2} has values beyond the header columns.`);
    }
    return {
      rowNumber: index + 2,
      values: Object.fromEntries(headers.map((header, column) => (
        [header, normalizeCellValue(header, cells[column])]
      )))
    };
  });

  return rows.sort(compareSpreadsheetRows);
}

function requiredValue(row, field, errors) {
  const value = row.values[field]?.trim();
  if (!value) errors.push(`Row ${row.rowNumber}: required field "${field}" is blank.`);
  return value;
}

function splitSelectors(value) {
  return [...new Set(value.split('|').map((part) => part.trim()).filter(Boolean))];
}

function normalizeUrl(value) {
  const url = new URL(value.trim());
  url.hash = '';
  return url.href;
}

function slugify(value) {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
    .replace(/-+$/g, '');
  return slug || 'online-class';
}

function resolveReference(type, selector, referenceSets, rowNumber, field, errors) {
  const matches = referenceSets[type].filter((document) => matchesReferenceSelector(document, selector));
  const uniqueMatches = [...new Map(matches.map((document) => [document._id, document])).values()];

  if (uniqueMatches.length === 0) {
    errors.push(`Row ${rowNumber}: ${field} reference did not resolve by _id, slug.current, title, or name (or is inactive).`);
    return null;
  }
  if (uniqueMatches.length > 1) {
    errors.push(`Row ${rowNumber}: ${field} reference is ambiguous; use a unique _id or slug.current.`);
    return null;
  }
  return uniqueMatches[0];
}

function matchesReferenceSelector(document, selector) {
  const normalizedSelector = selector.trim().toLocaleLowerCase();
  const normalizedSlug = slugify(selector).toLocaleLowerCase();
  return [document._id, document.slug, document.title, document.name]
    .some((value) => typeof value === 'string'
      && [normalizedSelector, normalizedSlug].includes(value.toLocaleLowerCase()));
}

function resolveOrCreateChildReference(type, selector, parentId, referenceSets, rowNumber, field, errors, createdReferences) {
  const config = type === 'modules'
    ? { documentType: 'module', parentField: 'subjectId', referenceField: 'subject', parentLabel: 'subject' }
    : { documentType: 'topic', parentField: 'moduleId', referenceField: 'module', parentLabel: 'module' };
  if (!parentId) {
    errors.push(`Row ${rowNumber}: cannot resolve or create ${field} without its parent ${config.parentLabel}.`);
    return null;
  }

  const matches = referenceSets[type].filter((document) => (
    document[config.parentField] === parentId && matchesReferenceSelector(document, selector)
  ));
  const uniqueMatches = [...new Map(matches.map((document) => [document._id, document])).values()];
  if (uniqueMatches.length > 1) {
    errors.push(`Row ${rowNumber}: ${field} is ambiguous within its parent; use a unique _id or slug.`);
    return null;
  }
  if (uniqueMatches.length === 1) return uniqueMatches[0];

  const idMatch = referenceSets[type].find((document) => (
    document._id.toLocaleLowerCase() === selector.trim().toLocaleLowerCase()
  ));
  if (idMatch) {
    errors.push(`Row ${rowNumber}: ${field} _id exists, but is not under the selected parent.`);
    return null;
  }

  const name = selector.trim();
  const slug = slugify(name);
  const id = `${config.documentType}-${randomUUID()}`;
  const reference = {
    _id: id,
    name,
    slug,
    [config.parentField]: parentId
  };
  referenceSets[type].push(reference);
  createdReferences.push({
    _id: id,
    _type: config.documentType,
    name,
    slug: { _type: 'slug', current: slug },
    [config.referenceField]: { _type: 'reference', _ref: parentId },
    isActive: true
  });
  return reference;
}

function resolveTopicWithoutModule(selector, subject, referenceSets, rowNumber, errors) {
  const subjectModuleIds = new Set(
    referenceSets.modules
      .filter((module) => module.subjectId === subject._id)
      .map((module) => module._id)
  );
  const matches = referenceSets.topics.filter((topic) => (
    subjectModuleIds.has(topic.moduleId) && matchesReferenceSelector(topic, selector)
  ));
  const uniqueMatches = [...new Map(matches.map((document) => [document._id, document])).values()];
  if (uniqueMatches.length > 1) {
    errors.push(`Row ${rowNumber}: topic is ambiguous within the selected subject; provide its module.`);
    return null;
  }
  if (uniqueMatches.length === 1) {
    return {
      topic: uniqueMatches[0],
      module: referenceSets.modules.find((item) => item._id === uniqueMatches[0].moduleId) || null
    };
  }
  errors.push(`Row ${rowNumber}: topic is missing within the selected subject; provide a module so it can be created under the correct parent.`);
  return null;
}

function resolveReferenceList(type, value, referenceSets, rowNumber, field, errors) {
  const selectors = splitSelectors(value);
  if (selectors.length === 0) {
    errors.push(`Row ${rowNumber}: required field "${field}" is blank.`);
    return null;
  }
  const result = [];
  for (const selector of selectors) {
    const document = resolveReference(type, selector, referenceSets, rowNumber, field, errors);
    if (document && !result.some((item) => item._id === document._id)) result.push(document);
  }
  return result.length === selectors.length || result.length > 0 ? result : null;
}

function validatePackCompatibility(pack, track, subject, platforms, rowNumber, warnings, errors) {
  if (pack.trackIds?.length && !pack.trackIds.includes(track._id)) {
    warnings.push(`Warning: Row ${rowNumber}: coursePack does not list the selected track; linking will continue.`);
  }
  if (pack.subjectIds?.length && !pack.subjectIds.includes(subject._id)) {
    warnings.push(`Warning: Row ${rowNumber}: coursePack does not list the selected subject; linking will continue.`);
  }
  if (platforms?.some(Boolean) && pack.platformIds?.length
    && !platforms.some((platform) => platform && pack.platformIds.includes(platform._id))) {
    errors.push(`Row ${rowNumber}: coursePack has no selected platform.`);
  }
}

function validateRows(rows, referenceSets) {
  const errors = [];
  const warnings = [];
  const preparedByIdentity = new Map();
  const createdReferences = [];
  const existingClassIds = new Set(
    referenceSets.classes.map((document) => document.classId?.toLocaleLowerCase()).filter(Boolean)
  );

  for (const row of rows) {
    const rowErrors = [];
    const title = requiredValue(row, 'title', rowErrors);
    const videoLink = requiredValue(row, 'videoLink', rowErrors);
    const trackSelector = requiredValue(row, 'track', rowErrors);
    const subjectSelector = requiredValue(row, 'subject', rowErrors);
    const moduleSelector = row.values.module;
    const topicSelector = row.values.topic;
    const mappedBookSelector = row.values.mappedBook;
    const coursePackValue = requiredValue(row, 'coursePack', rowErrors);
    const videoType = row.values.videoType || 'longFormat';
    const status = row.values.status || 'Active';
    const duration = row.values.duration;

    if (!VIDEO_TYPES.has(videoType)) {
      rowErrors.push(`Row ${row.rowNumber}: videoType must be "longFormat" or "shortReel".`);
    }
    if (!STATUSES.has(status)) {
      rowErrors.push(`Row ${row.rowNumber}: status must be "Active" or "Inactive".`);
    }
    if (duration && duration.length > 20) {
      rowErrors.push(`Row ${row.rowNumber}: duration exceeds the 20-character limit.`);
    }
    if (row.values.imageR2Url) {
      try {
        const imageUrl = new URL(row.values.imageR2Url);
        if (!['http:', 'https:'].includes(imageUrl.protocol)) throw new Error();
      } catch {
        rowErrors.push(`Row ${row.rowNumber}: imageR2Url must be a valid HTTP(S) URL.`);
      }
    }
    let normalizedVideoLink;
    if (videoLink) {
      try {
        const url = new URL(videoLink);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
        normalizedVideoLink = normalizeUrl(videoLink);
      } catch {
        rowErrors.push(`Row ${row.rowNumber}: videoLink must be a valid HTTP(S) URL.`);
      }
    }
    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      continue;
    }

    const track = resolveReference('tracks', trackSelector, referenceSets, row.rowNumber, 'track', errors);
    const subject = resolveReference('subjects', subjectSelector, referenceSets, row.rowNumber, 'subject', errors);
    let module = moduleSelector && subject
      ? resolveOrCreateChildReference('modules', moduleSelector, subject._id, referenceSets, row.rowNumber, 'module', errors, createdReferences)
      : null;
    let topic = null;
    if (topicSelector && subject) {
      if (moduleSelector) {
        topic = module
          ? resolveOrCreateChildReference('topics', topicSelector, module._id, referenceSets, row.rowNumber, 'topic', errors, createdReferences)
          : null;
      } else {
        const resolvedTopic = resolveTopicWithoutModule(topicSelector, subject, referenceSets, row.rowNumber, errors);
        topic = resolvedTopic?.topic || null;
        module = resolvedTopic?.module || null;
      }
    }
    const mappedBook = mappedBookSelector
      ? resolveReference('books', mappedBookSelector, referenceSets, row.rowNumber, 'mappedBook', errors)
      : null;
    const packs = resolveReferenceList(
      'packs',
      coursePackValue,
      referenceSets,
      row.rowNumber,
      'coursePack',
      errors
    );
    const subTopic = row.values.subTopic
      ? resolveReference('subTopics', row.values.subTopic, referenceSets, row.rowNumber, 'subTopic', errors)
      : null;
    if (!track || !subject || !packs
      || (moduleSelector && !module)
      || (topicSelector && !topic)
      || (mappedBookSelector && !mappedBook)) continue;

    let platforms;
    if (row.values.platform) {
      platforms = resolveReferenceList(
        'platforms',
        row.values.platform,
        referenceSets,
        row.rowNumber,
        'platform',
        errors
      );
    } else {
      platforms = [null];
    }
    if (!platforms?.length) continue;
    if (row.values.classId && platforms.filter(Boolean).length > 1) {
      errors.push(`Row ${row.rowNumber}: classId can be used with only one platform; omit it to generate platform-specific IDs.`);
      continue;
    }

    const rowErrorCount = errors.length;
    for (const pack of packs) {
      validatePackCompatibility(pack, track, subject, platforms, row.rowNumber, warnings, errors);
    }
    if (errors.length > rowErrorCount) continue;

    const packAssignments = new Map();
    for (const platform of platforms) packAssignments.set(platform?._id || null, []);
    for (const pack of packs) {
      const matchingPlatforms = platforms.filter((platform) => (
        !platform || !pack.platformIds?.length || pack.platformIds.includes(platform._id)
      ));
      if (matchingPlatforms.length === 0) {
        errors.push(`Row ${row.rowNumber}: no selected platform can be attached to a selected coursePack.`);
        continue;
      }
      for (const platform of matchingPlatforms) {
        packAssignments.get(platform?._id || null).push(pack);
      }
    }
    if ([...packAssignments.values()].some((assignedPacks) => assignedPacks.length === 0)) {
      errors.push(`Row ${row.rowNumber}: at least one selected platform does not match a selected coursePack.`);
      continue;
    }

    for (const platform of platforms) {
      const platformId = platform?._id || null;
      const videoIdentity = [
        `video:${normalizedVideoLink}`,
        `track:${track._id}`,
        `platform:${platformId || ''}`,
        `subject:${subject._id}`,
        `module:${module?._id || ''}`,
        `topic:${topic?._id || ''}`,
        `subTopic:${subTopic?._id || ''}`
      ].join('\u0000');
      const classIdentity = row.values.classId
        ? `classId:${row.values.classId.toLocaleLowerCase()}`
        : null;
      const previousByVideo = preparedByIdentity.get(videoIdentity);
      const previousByClassId = classIdentity ? preparedByIdentity.get(classIdentity) : null;
      if (previousByVideo && previousByClassId && previousByVideo !== previousByClassId) {
        errors.push(`Row ${row.rowNumber}: videoLink and classId identify different input classes.`);
        continue;
      }
      const previous = previousByVideo || previousByClassId;

      const byClassId = row.values.classId
        ? referenceSets.classes.filter((item) => item.classId?.toLocaleLowerCase() === row.values.classId.toLocaleLowerCase())
        : [];
      const byVideoAndReferences = referenceSets.classes.filter((item) => {
        if ((item.trackId || null) !== track._id
          || (item.platformId || null) !== platformId
          || (item.subjectId || null) !== subject._id
          || (item.moduleId || null) !== (module?._id || null)
          || (item.topicId || null) !== (topic?._id || null)
          || (item.subTopicId || null) !== (subTopic?._id || null)
          || !item.videoLink) return false;
        try {
          return normalizeUrl(item.videoLink) === normalizedVideoLink;
        } catch {
          return false;
        }
      });
      const matches = [...new Map([...byClassId, ...byVideoAndReferences].map((item) => [item._id, item])).values()];
      if (matches.length > 1) {
        errors.push(`Row ${row.rowNumber}: videoLink/classId matches multiple onlineClass documents; resolve the duplicates in Sanity first.`);
        continue;
      }

      const existing = matches[0];
      let classId = row.values.classId || existing?.classId || previous?.payload.classId;
      if (!classId) {
        do {
          classId = `XC-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`;
        } while (existingClassIds.has(classId.toLocaleLowerCase()));
      }
      const reservedClassId = classId.toLocaleLowerCase();
      if (existingClassIds.has(reservedClassId)
        && existing?.classId?.toLocaleLowerCase() !== reservedClassId
        && previous?.payload.classId?.toLocaleLowerCase() !== reservedClassId) {
        errors.push(`Row ${row.rowNumber}: classId is already used by another onlineClass.`);
        continue;
      }
      existingClassIds.add(reservedClassId);

      const payload = {
        _type: 'onlineClass',
        classId,
        title,
        slug: {
          _type: 'slug',
          current: row.values.slug
            ? slugify(row.values.slug)
            : existing?.slug?.current || previous?.payload.slug.current || slugify(title)
        },
        track: { _type: 'reference', _ref: track._id },
        subject: { _type: 'reference', _ref: subject._id },
        videoLink,
        videoType,
        status
      };
      if (platform) payload.platform = { _type: 'reference', _ref: platform._id };
      if (module) payload.module = { _type: 'reference', _ref: module._id };
      if (topic) payload.topic = { _type: 'reference', _ref: topic._id };
      if (subTopic) payload.subTopic = { _type: 'reference', _ref: subTopic._id };
      if (mappedBook) payload.mappedBook = { _type: 'reference', _ref: mappedBook._id };
      if (duration) payload.duration = duration;
      if (row.values.teacherName) payload.teacherName = row.values.teacherName;
      if (row.values.imageR2Url) payload.imageR2Url = row.values.imageR2Url;
      if (previous) {
        if (JSON.stringify(previous.payload) !== JSON.stringify(payload)) {
          const differingFields = Object.keys(payload).filter((key) => (
            JSON.stringify(previous.payload[key]) !== JSON.stringify(payload[key])
          ));
          if (previousByVideo === previous
            && differingFields.every((field) => field === 'title' || field === 'slug')) {
            warnings.push(`Warning: Row ${row.rowNumber}: duplicate video/platform has a different title; keeping the first title and merging course pack links.`);
          } else {
            errors.push(`Row ${row.rowNumber}: repeated class identity has conflicting fields (${differingFields.join(', ')}); keep one consistent row per video and platform.`);
            continue;
          }
        }
        for (const pack of packAssignments.get(platformId)) {
          if (!previous.packs.some((item) => item._id === pack._id)) previous.packs.push(pack);
        }
        if (classIdentity) preparedByIdentity.set(classIdentity, previous);
      } else {
        const plan = {
          rowNumber: row.rowNumber,
          platform,
          packs: packAssignments.get(platformId),
          existing,
          payload
        };
        preparedByIdentity.set(videoIdentity, plan);
        if (classIdentity) preparedByIdentity.set(classIdentity, plan);
      }
    }
  }

  return {
    prepared: [...new Set(preparedByIdentity.values())],
    createdReferences: [...new Map(createdReferences.map((document) => [document._id, document])).values()],
    errors,
    warnings
  };
}

function createClientFor(mode) {
  const token = process.env.SANITY_API_WRITE_TOKEN
    || process.env.SANITY_WRITE_TOKEN
    || process.env.VITE_SANITY_API_WRITE_TOKEN;
  if (mode === 'apply' && !token) {
    throw new Error('Apply mode requires SANITY_API_WRITE_TOKEN, SANITY_WRITE_TOKEN, or VITE_SANITY_API_WRITE_TOKEN.');
  }
  return createClient({
    projectId: PROJECT_ID,
    dataset: DATASET,
    apiVersion: API_VERSION,
    useCdn: false,
    ...(token ? { token } : {})
  });
}

function mergePackReferences(pack, documentIds) {
  const merged = [];
  const seen = new Set();
  for (const documentId of documentIds) {
    if (seen.has(documentId)) continue;
    seen.add(documentId);
    merged.push(pack.classes?.find((item) => item?._ref === documentId) || {
      _key: randomBytes(6).toString('hex'),
      _type: 'reference',
      _ref: documentId
    });
  }
  for (const item of pack.classes || []) {
    if (!item?._ref) {
      merged.push(item);
      continue;
    }
    if (seen.has(item._ref)) continue;
    seen.add(item._ref);
    merged.push(item);
  }
  return merged;
}

async function applyImport(client, prepared, referenceSets, createdReferences) {
  const transaction = client.transaction();
  const documentIdsByPlan = new Map();
  const newDocuments = [];

  for (const document of createdReferences) transaction.create(document);

  for (const plan of prepared) {
    const documentId = plan.existing?._id || `onlineClass-${randomUUID()}`;
    documentIdsByPlan.set(plan, documentId);
    if (plan.existing) {
      const patchData = { ...plan.payload };
      delete patchData._type;
      transaction.patch(documentId, (patch) => (
        patch.ifRevisionId(plan.existing._rev).set(patchData)
      ));
    } else {
      transaction.create({ _id: documentId, ...plan.payload });
      newDocuments.push(documentId);
    }
  }

  const documentIdsByPack = new Map();
  for (const plan of prepared) {
    const documentId = documentIdsByPlan.get(plan);
    for (const pack of plan.packs) {
      if (!documentIdsByPack.has(pack._id)) documentIdsByPack.set(pack._id, new Set());
      documentIdsByPack.get(pack._id).add(documentId);
    }
  }

  let packsChanged = 0;
  for (const [packId, documentIds] of documentIdsByPack) {
    const pack = referenceSets.packs.find((item) => item._id === packId);
    const draftPack = referenceSets.draftPacks.find((item) => item._id === `drafts.${packId}`);
    const publishedClasses = mergePackReferences(pack, documentIds);
    const draftClasses = draftPack ? mergePackReferences(draftPack, documentIds) : null;
    let packChanged = false;
    if (JSON.stringify(pack.classes || []) !== JSON.stringify(publishedClasses)) {
      transaction.patch(packId, (patch) => (
        patch.ifRevisionId(pack._rev).set({ classes: publishedClasses })
      ));
      packChanged = true;
    }
    if (draftPack && JSON.stringify(draftPack.classes || []) !== JSON.stringify(draftClasses)) {
      transaction.patch(draftPack._id, (patch) => (
        patch.ifRevisionId(draftPack._rev).set({ classes: draftClasses })
      ));
      packChanged = true;
    }
    if (packChanged) packsChanged += 1;
  }

  await transaction.commit();
  return {
    created: newDocuments.length,
    updated: prepared.length - newDocuments.length,
    packsChanged
  };
}

async function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`Argument error: ${error.message}`);
    showHelp();
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    showHelp();
    return;
  }

  let rows;
  try {
    rows = await readSpreadsheet(options.filePath);
  } catch (error) {
    console.error(`Input error: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  let client;
  try {
    client = createClientFor(options.mode);
  } catch (error) {
    console.error(`Configuration error: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  let referenceSets;
  try {
    referenceSets = await client.fetch(LOOKUP_QUERY);
  } catch {
    console.error('Unable to read Sanity references and existing classes. Check network access and Sanity read permissions.');
    process.exitCode = 1;
    return;
  }

  const { prepared, createdReferences, errors, warnings } = validateRows(rows, referenceSets);
  for (const warning of warnings) console.warn(warning);
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    console.error(`Validation failed: ${errors.length} issue(s); no Sanity writes were made.`);
    process.exitCode = 1;
    return;
  }

  const packsToUpdate = new Set(prepared.flatMap((plan) => plan.packs.map((pack) => pack._id))).size;
  const creates = prepared.filter((plan) => !plan.existing).length;
  const updates = prepared.length - creates;

  if (options.mode === 'dry-run') {
    console.log(`DRY RUN: validated ${rows.length} row(s); would create ${creates} and update ${updates} onlineClass document(s); would create ${createdReferences.length} missing module/topic reference(s); would check ${packsToUpdate} course pack(s) for reference merges. No writes made.`);
    return;
  }

  try {
    const result = await applyImport(client, prepared, referenceSets, createdReferences);
    console.log(`Import complete: created ${result.created} onlineClass document(s) and ${createdReferences.length} module/topic reference(s), updated ${result.updated} onlineClass document(s); updated ${result.packsChanged} course pack(s).`);
  } catch {
    console.error('Sanity mutation failed. No success is assumed; check Sanity permissions and current document revisions before retrying.');
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Import failed unexpectedly (${error.name || 'unknown error'}); sensitive values were not displayed.`);
  process.exitCode = 1;
});
