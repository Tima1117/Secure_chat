import Joi from 'joi';

export function validateRequest(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      return res.status(400).json({ errors });
    }
    
    next();
  };
}

// Validation schemas
export const schemas = {
  register: Joi.object({
    username: Joi.string().pattern(/^[a-zA-Z0-9]+$/).min(3).max(50).required()
      .messages({
        'string.pattern.base': 'Username must contain only letters and numbers (a-z, A-Z, 0-9)',
        'string.min': 'Username must be at least 3 characters',
        'string.max': 'Username must be at most 50 characters',
        'any.required': 'Username is required'
      }),
    email: Joi.string().email().optional().allow(''),
    phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional().allow(''),
    password: Joi.string().min(8).required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'any.required': 'Password is required'
      }),
    displayName: Joi.string().max(100).optional().allow(''),
    publicKey: Joi.string().optional().allow(''),
  }),

  login: Joi.object({
    username: Joi.string().optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().optional(),
    password: Joi.string().required(),
  }).or('username', 'email', 'phone'),

  verifyCode: Joi.object({
    email: Joi.string().email().optional(),
    phone: Joi.string().optional(),
    code: Joi.string().length(6).required(),
  }).or('email', 'phone'),

  sendMessage: Joi.object({
    chatId: Joi.string().uuid().required(),
    content: Joi.string().max(10000).optional(),
    encryptedContent: Joi.string().optional(),
    type: Joi.string().valid('text', 'image', 'video', 'audio', 'file', 'voice', 'sticker', 'gif').default('text'),
    replyTo: Joi.string().uuid().optional(),
  }),

  createChat: Joi.object({
    type: Joi.string().valid('private', 'group', 'channel').required(),
    name: Joi.string().max(100).optional(),
    description: Joi.string().max(500).optional(),
    memberIds: Joi.array().items(Joi.string().uuid()).min(1).required(),
  }),

  updateProfile: Joi.object({
    displayName: Joi.string().max(100).optional(),
    bio: Joi.string().max(500).optional(),
    publicKey: Joi.string().optional(),
  }),
};
