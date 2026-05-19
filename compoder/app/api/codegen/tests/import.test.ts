jest.mock('mongoose', () => ({
  Schema: jest.fn(),
  model: jest.fn(),
  connect: jest.fn(),
  Types: { ObjectId: { isValid: () => true } },
}));

jest.mock('@/lib/db/mongo', () => ({
  connectToDatabase: jest.fn().mockResolvedValue(undefined),
}));

const mockSave = jest.fn().mockImplementation(function(this: any) {
  this._id = 'new-id';
  return Promise.resolve(this);
});
let createdData: any = null;
const MockCodegenModel = function(this: any, data: any) {
  createdData = { ...data };      
  this.__data = data;     
  Object.assign(this, data);
  this.save = mockSave.bind(this);
  return this;
} as any;
MockCodegenModel.findOne = jest.fn();
MockCodegenModel.prototype.save = mockSave;

jest.mock('@/lib/db/codegen/schema', () => ({
  CodegenModel: MockCodegenModel,
}));

import { POST } from '../import/route';
import { CodegenModel } from '@/lib/db/codegen/schema';

describe('POST /api/codegen/import', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSave.mockClear();
    (CodegenModel.findOne as jest.Mock).mockClear();
    createdData = null;
  });

  it('should return 400 if no file uploaded', async () => {
    const formData = new FormData();
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(400);
    expect(json.error).toBe('Please upload a JSON file');
  });

  it('should return 400 for invalid JSON syntax', async () => {
    const file = new File(['{ invalid json }'], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(400);
    expect(json.error).toBe('Invalid JSON format');
  });

  it('should return 400 if missing required field (model)', async () => {
    const incomplete = {
      title: 'No Model',
      description: 'Missing model',
      fullStack: true,
      guides: [],
      codeRendererUrl: 'http://test',
      rules: [],
    };
    const file = new File([JSON.stringify(incomplete)], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(400);
    expect(json.error).toContain('Missing field: model');
  });

  it('should return 400 if rule type is invalid', async () => {
    const invalidRule = {
      title: 'Bad Rule',
      description: 'desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [{ type: 'invalid-type', description: 'test' }],
    };
    const file = new File([JSON.stringify(invalidRule)], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(400);
    expect(json.error).toContain('Invalid rule type');
  });

  it('should return 400 if rule missing description', async () => {
    const noDescRule = {
      title: 'No Desc',
      description: 'desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [{ type: 'styles' }],
    };
    const file = new File([JSON.stringify(noDescRule)], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(400);
    expect(json.error).toContain('Each rule must have description string');
  });

  it('should return 409 if template with same title already exists', async () => {
    const validCodegen = {
      title: 'Existing',
      description: 'desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [{ type: 'styles', description: 'test' }],
    };
    (CodegenModel.findOne as jest.Mock)
      .mockResolvedValueOnce({ fullStack: 'React' })
      .mockResolvedValueOnce({ title: 'Existing' });
    const file = new File([JSON.stringify(validCodegen)], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();
    expect(response.status).toBe(409);
    expect(json.error).toContain('already exists');
  });

  it('should create template with isImported=true, importedFrom, exportCount=0', async () => {
    const validCodegen = {
      title: 'Fresh',
      description: 'desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [{ type: 'styles', description: 'test' }],
    };
    (CodegenModel.findOne as jest.Mock)
      .mockResolvedValueOnce({ fullStack: 'React' })
      .mockResolvedValueOnce(null);

    const file = new File([JSON.stringify(validCodegen)], 'template.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(json).toHaveProperty('id', 'new-id');
    expect(json.message).toBe('Imported successfully');
    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(createdData).toMatchObject({
      title: 'Fresh',
      isImported: true,
      importedFrom: 'user-import',
      exportCount: 0,
    });
  });

  it('should correctly convert fullStack boolean to string when DB stores string', async () => {
    const validCodegen = {
      title: 'Convert Test',
      description: 'desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [{ type: 'styles', description: 'test' }],
    };
    (CodegenModel.findOne as jest.Mock)
      .mockResolvedValueOnce({ fullStack: 'React' })
      .mockResolvedValueOnce(null);
    const file = new File([JSON.stringify(validCodegen)], 'test.json', { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', file);
    const request = { formData: async () => formData } as any;
    await POST(request);
    expect(createdData.fullStack).toBe('React');
  });
});