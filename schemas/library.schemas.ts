export const addBookSuccessSchema = {
  type: 'object',
  required: ['Msg', 'ID'],
  properties: {
    Msg: { type: 'string', minLength: 1 },
    ID: { type: 'string', minLength: 1 },
  },
  additionalProperties: false,
} as const;

export const getBookSuccessSchema = {
  type: 'array',
  minItems: 1,
  items: {
    type: 'object',
    required: ['book_name', 'isbn', 'aisle', 'author'],
    properties: {
      book_name: { type: 'string', minLength: 1 },
      isbn: { type: 'string', minLength: 1 },
      aisle: { type: 'string', pattern: '^[0-9]+$' },
      author: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
} as const;

export const deleteBookSuccessSchema = {
  type: 'object',
  required: ['msg'],
  properties: {
    msg: { type: 'string', minLength: 1 },
  },
  additionalProperties: false,
} as const;

/**
 * Flexible error contract for 404 responses:
 * The external API uses lowercase `msg`, while other error endpoints may vary.
 */
export const errorResponseSchema = {
  type: 'object',
  minProperties: 1,
  properties: {
    msg: { type: 'string', minLength: 1 },
    Msg: { type: 'string', minLength: 1 },
    error: { type: 'string', minLength: 1 },
  },
  additionalProperties: true,
} as const;
