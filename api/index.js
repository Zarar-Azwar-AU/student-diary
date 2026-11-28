var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// shared/constants.ts
var SIMULATED_DELIVERY = "In-app only. No email or SMS was sent.";
var MAX_IMAGE_BYTES = 1024 * 1024;
var ALLOWED_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp"
];

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json2 = JSON.stringify(obj, null, 2);
  return json2.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me2 = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me2._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me2._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me2 = this;
      return OK(function(...args) {
        const parsedArgs = me2._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me2._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// worker/src/http.ts
var HttpError = class extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
};
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "content-type, x-demo-user-id",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS"
    }
  });
}
function errorResponse(error) {
  if (error instanceof HttpError) {
    return json({ error: { code: error.code, message: error.message, details: error.details } }, error.status);
  }
  if (error instanceof ZodError) {
    return json(
      {
        error: {
          code: "validation",
          message: "Some fields need attention.",
          details: error.flatten()
        }
      },
      400
    );
  }
  console.error(error);
  return json({ error: { code: "internal", message: "Something went wrong on the server." } }, 500);
}
async function readJson(request) {
  const text = await request.text();
  if (text.length > 25e5) {
    throw new HttpError(413, "payload_too_large", "That upload is too large. Images must be 1 MB or smaller.");
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "validation", "Request body must be JSON.");
  }
}
function todayUtc(now = /* @__PURE__ */ new Date()) {
  return now.toISOString().slice(0, 10);
}
function foldIncludes(haystack, needle) {
  const query = needle.trim().toLowerCase();
  if (!query) return true;
  return haystack.toLowerCase().includes(query);
}

// worker/src/authz.ts
async function loadScope(repo) {
  const [users, classes2, assignments, links] = await Promise.all([
    repo.listUsers(),
    repo.listClasses(),
    repo.listAssignments(),
    repo.listLinks()
  ]);
  return { users, classes: classes2, assignments, links };
}
function nameOf(scope, id) {
  return scope.users.find((user2) => user2.id === id)?.displayName ?? "Unknown";
}
function classOf(scope, id) {
  if (!id) return void 0;
  return scope.classes.find((room) => room.id === id);
}
function teaches(scope, teacherId, classId) {
  return scope.assignments.some((row) => row.teacherId === teacherId && row.classId === classId);
}
function activeLinks(scope, parentId) {
  return scope.links.filter((link) => link.parentId === parentId && link.status === "active");
}
function activeGuardianIds(scope, studentId) {
  return scope.links.filter((link) => link.studentId === studentId && link.status === "active").map((link) => link.parentId);
}
function studentsInClass(scope, classId) {
  return scope.users.filter((user2) => user2.role === "student" && user2.status === "active" && user2.classId === classId);
}
function canReadStudent(actor, student, scope) {
  if (student.role !== "student" || student.status === "deactivated") return false;
  if (actor.role === "principal") return true;
  if (actor.role === "admin") return false;
  if (actor.role === "student") return actor.id === student.id;
  if (actor.role === "parent") return activeLinks(scope, actor.id).some((link) => link.studentId === student.id);
  if (actor.role === "teacher") return Boolean(student.classId && teaches(scope, actor.id, student.classId));
  return false;
}
function assertStudent(scope, studentId) {
  const student = scope.users.find((user2) => user2.id === studentId);
  if (!student || student.role !== "student") {
    throw new HttpError(404, "not_found", "That student could not be found.");
  }
  return student;
}
function assertCanReadStudent(actor, student, scope) {
  if (!canReadStudent(actor, student, scope)) {
    throw new HttpError(403, "forbidden", "You cannot view this student\u2019s records.");
  }
}
function assertCanWriteAttendance(actor, classId, scope) {
  if (actor.role !== "teacher" || !teaches(scope, actor.id, classId)) {
    throw new HttpError(403, "forbidden", "Only the assigned teacher can change this attendance.");
  }
}
function canReadThread(actor, student, scope) {
  if (actor.role === "principal" || actor.role === "admin") return false;
  return canReadStudent(actor, student, scope);
}
function visibleClassIds(actor, scope) {
  if (actor.role === "principal") return "all";
  if (actor.role === "teacher") {
    return scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId);
  }
  if (actor.role === "student") return actor.classId ? [actor.classId] : [];
  if (actor.role === "parent") {
    const ids = /* @__PURE__ */ new Set();
    for (const link of activeLinks(scope, actor.id)) {
      const student = scope.users.find((user2) => user2.id === link.studentId);
      if (student?.classId) ids.add(student.classId);
    }
    return [...ids];
  }
  return [];
}
function canSeeAnnouncement(actor, announcement, scope) {
  if (actor.role === "principal" || actor.role === "admin") return true;
  if (announcement.scope === "school") return true;
  const classes2 = visibleClassIds(actor, scope);
  if (classes2 === "all") return true;
  return Boolean(announcement.classId && classes2.includes(announcement.classId));
}

// worker/src/validate.ts
var roleSchema = external_exports.enum(["principal", "admin", "teacher", "student", "parent"]);
var attendanceStatusSchema = external_exports.enum(["present", "absent", "late", "excused"]);
var homeworkCreateSchema = external_exports.object({
  classId: external_exports.string().min(1),
  subject: external_exports.string().trim().min(2).max(80),
  title: external_exports.string().trim().min(3).max(140),
  instructions: external_exports.string().trim().min(10).max(5e3),
  dueAt: external_exports.string().datetime(),
  lifecycle: external_exports.enum(["published", "draft"]).default("published"),
  imageDataUrl: external_exports.string().nullable().optional(),
  imageName: external_exports.string().trim().max(120).optional()
});
var homeworkPatchSchema = homeworkCreateSchema.partial().extend({
  lifecycle: external_exports.enum(["published", "draft", "archived"]).optional()
});
var commentSchema = external_exports.object({
  studentId: external_exports.string().min(1),
  body: external_exports.string().trim().min(2).max(2e3)
});
var flagSchema = external_exports.object({
  studentId: external_exports.string().min(1),
  reason: external_exports.string().trim().min(3).max(500)
});
var attendanceSaveSchema = external_exports.object({
  classId: external_exports.string().min(1),
  date: external_exports.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date."),
  records: external_exports.array(
    external_exports.object({
      studentId: external_exports.string().min(1),
      status: attendanceStatusSchema,
      note: external_exports.string().trim().max(500).nullable().optional()
    })
  ).min(1).max(200)
});
var progressCreateSchema = external_exports.object({
  studentId: external_exports.string().min(1),
  subject: external_exports.string().trim().min(2).max(80),
  body: external_exports.string().trim().min(10).max(4e3)
});
var progressPatchSchema = external_exports.object({
  subject: external_exports.string().trim().min(2).max(80).optional(),
  body: external_exports.string().trim().min(10).max(4e3).optional()
});
var meetingCreateSchema = external_exports.object({
  title: external_exports.string().trim().min(3).max(140),
  studentId: external_exports.string().min(1),
  parentId: external_exports.string().min(1),
  teacherId: external_exports.string().min(1),
  startsAt: external_exports.string().datetime(),
  endsAt: external_exports.string().datetime(),
  location: external_exports.string().trim().min(2).max(120),
  agenda: external_exports.string().trim().min(3).max(2e3)
});
var meetingRespondSchema = external_exports.object({
  decision: external_exports.enum(["accepted", "declined"])
});
var announcementCreateSchema = external_exports.object({
  title: external_exports.string().trim().min(3).max(160),
  body: external_exports.string().trim().min(10).max(5e3),
  scope: external_exports.enum(["school", "class"]),
  classId: external_exports.string().min(1).nullable().optional(),
  requiresAck: external_exports.boolean().optional()
});
var acknowledgeSchema = external_exports.object({
  studentId: external_exports.string().min(1),
  signedName: external_exports.string().trim().min(3).max(120),
  acceptedClauses: external_exports.tuple([external_exports.literal(true), external_exports.literal(true), external_exports.literal(true)])
});
var userCreateSchema = external_exports.object({
  displayName: external_exports.string().trim().min(2).max(80),
  email: external_exports.string().trim().email().max(160),
  role: roleSchema,
  classId: external_exports.string().min(1).nullable().optional(),
  status: external_exports.enum(["active", "pending"]).optional()
});
var userPatchSchema = external_exports.object({
  displayName: external_exports.string().trim().min(2).max(80).optional(),
  status: external_exports.enum(["active", "deactivated", "pending"]).optional(),
  classId: external_exports.string().min(1).nullable().optional()
});
var assignmentSchema = external_exports.object({
  teacherId: external_exports.string().min(1),
  classId: external_exports.string().min(1),
  isLead: external_exports.boolean().optional()
});
var linkCreateSchema = external_exports.object({
  parentId: external_exports.string().min(1),
  studentId: external_exports.string().min(1),
  relationship: external_exports.string().trim().min(2).max(40),
  status: external_exports.enum(["active", "needs_review"]).optional()
});
var linkPatchSchema = external_exports.object({
  status: external_exports.enum(["active", "needs_review"]),
  relationship: external_exports.string().trim().min(2).max(40).optional()
});
var settingsPatchSchema = external_exports.object({
  schoolName: external_exports.string().trim().min(2).max(120).optional(),
  academicYear: external_exports.string().trim().min(4).max(40).optional(),
  termLabel: external_exports.string().trim().min(2).max(40).optional()
});
var classPatchSchema = external_exports.object({
  name: external_exports.string().trim().min(2).max(80).optional(),
  room: external_exports.string().trim().min(1).max(40).optional(),
  gradeLabel: external_exports.string().trim().min(2).max(40).optional()
});
var preferencesSchema = external_exports.object({
  timeStyle: external_exports.enum(["short", "medium", "long"])
});
function parseOptionalImage(dataUrl, name) {
  if (dataUrl === void 0) return void 0;
  if (dataUrl === null || dataUrl === "") return null;
  const match = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) {
    throw new HttpError(400, "validation", "Attach a JPG, PNG, GIF, or WEBP image, or remove the file.");
  }
  const mime = match[1];
  if (!ALLOWED_IMAGE_MIME.includes(mime)) {
    throw new HttpError(400, "validation", "Attach a JPG, PNG, GIF, or WEBP image.");
  }
  const binary = atob(match[2]);
  if (binary.length > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "validation", "Images must be 1 MB or smaller.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  if (!magicOk(mime, bytes)) {
    throw new HttpError(400, "validation", "The file contents do not match the image type.");
  }
  return {
    dataUrl,
    mime,
    bytes: bytes.byteLength,
    name: (name?.trim() || "worksheet").slice(0, 120)
  };
}
function magicOk(mime, bytes) {
  if (bytes.length < 12) return false;
  if (mime === "image/png") return bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  if (mime === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216;
  if (mime === "image/gif") return bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70;
  return bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80;
}
function initialsFrom(name) {
  const parts = name.trim().split(/\s+/).filter((part) => /^[A-Za-z]/.test(part));
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "NA";
}

// worker/src/app.ts
function me(ctx) {
  if (!ctx.actor) throw new HttpError(401, "unauthorized", "Choose a demo profile.");
  return ctx.actor;
}
function requireAdmin(user2) {
  if (user2.role !== "admin") throw new HttpError(403, "forbidden", "Only an admin can do that.");
}
async function pushNotice(repo, input) {
  await repo.insertNotification({
    id: crypto.randomUUID(),
    userId: input.userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
    readAt: null,
    deliveryLabel: SIMULATED_DELIVERY,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
}
async function recordAudit(repo, actorId, action, entityType, entityId, detail) {
  await repo.insertAudit({
    id: crypto.randomUUID(),
    actorId,
    action,
    entityType,
    entityId,
    detailJson: JSON.stringify(detail),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
}
function publicUser(user2) {
  return {
    id: user2.id,
    displayName: user2.displayName,
    role: user2.role,
    status: user2.status,
    initials: user2.initials,
    classId: user2.classId,
    studentNumber: user2.studentNumber
  };
}
function subtitle(user2, scope) {
  if (user2.status === "pending") return "Pending activation";
  if (user2.role === "principal") return "Principal & head of school";
  if (user2.role === "admin") return "Systems & data administrator";
  if (user2.role === "teacher") {
    const names = scope.assignments.filter((row) => row.teacherId === user2.id).map((row) => classOf(scope, row.classId)?.name).filter(Boolean);
    return names.length ? `Teacher \xB7 ${names.join(", ")}` : "Teacher";
  }
  if (user2.role === "student") {
    const room = classOf(scope, user2.classId);
    return `${room?.name ?? "Student"}${user2.studentNumber ? ` \xB7 ${user2.studentNumber}` : ""}`;
  }
  const children = activeLinks(scope, user2.id).map((link) => scope.users.find((person) => person.id === link.studentId)?.displayName).filter(Boolean);
  return children.length ? `Parent of ${children.join(" & ")}` : "Parent / guardian";
}
function openThreads(comments, scope, homeworkId) {
  const groups = /* @__PURE__ */ new Map();
  for (const comment of comments) {
    if (comment.homeworkId !== homeworkId) continue;
    const list = groups.get(comment.studentId) ?? [];
    list.push(comment);
    groups.set(comment.studentId, list);
  }
  const open = [];
  for (const [studentId, list] of groups) {
    list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const last = list[list.length - 1];
    const author = scope.users.find((user2) => user2.id === last.authorId);
    if (author?.role === "student") {
      open.push({
        studentId,
        studentName: author.displayName,
        body: last.body,
        createdAt: last.createdAt
      });
    }
  }
  return open;
}
function homeworkVisible(actor, homework, scope, studentId) {
  if (homework.lifecycle === "draft" && homework.teacherId !== actor.id) return false;
  if (actor.role === "admin") return false;
  if (actor.role === "principal") return homework.lifecycle !== "draft";
  if (actor.role === "teacher") return teaches(scope, actor.id, homework.classId);
  const student = scope.users.find((user2) => user2.id === studentId);
  if (!student || student.classId !== homework.classId) return false;
  return homework.lifecycle !== "draft" && canReadStudent(actor, student, scope);
}
function cardFor(homework, scope, statuses, comments, studentId, actor) {
  const related = statuses.filter((row) => row.homeworkId === homework.id);
  const mine = studentId ? related.find((row) => row.studentId === studentId) ?? null : null;
  const showAggregates = actor.role === "teacher" || actor.role === "principal";
  const room = classOf(scope, homework.classId);
  return {
    id: homework.id,
    classId: homework.classId,
    className: room?.name ?? "Class",
    subject: homework.subject,
    title: homework.title,
    instructions: homework.instructions,
    dueAt: homework.dueAt,
    lifecycle: homework.lifecycle,
    teacherId: homework.teacherId,
    teacherName: nameOf(scope, homework.teacherId),
    hasImage: homework.hasImage,
    imageName: homework.imageName,
    imageBytes: homework.imageBytes,
    myState: mine?.state ?? null,
    completeCount: showAggregates ? related.filter((row) => row.state === "complete").length : null,
    flaggedCount: showAggregates ? related.filter((row) => row.state === "flagged").length : null,
    studentCount: showAggregates ? studentsInClass(scope, homework.classId).length : null,
    openQuestionCount: showAggregates ? openThreads(comments, scope, homework.id).length : null,
    threadCount: studentId ? comments.filter((row) => row.homeworkId === homework.id && row.studentId === studentId).length : 0
  };
}
function focusStudentId(actor, scope, requested) {
  if (actor.role === "student") {
    if (requested && requested !== actor.id) {
      throw new HttpError(403, "forbidden", "You cannot view another student\u2019s records.");
    }
    return actor.id;
  }
  if (actor.role === "parent") {
    const links = activeLinks(scope, actor.id);
    const id = requested || links[0]?.studentId || "";
    if (!id) throw new HttpError(404, "not_found", "No linked child is on this account yet.");
    assertCanReadStudent(actor, assertStudent(scope, id), scope);
    return id;
  }
  return requested;
}
async function health() {
  return { ok: true, service: "student-diary", simulatedDelivery: SIMULATED_DELIVERY };
}
async function profiles(ctx) {
  const scope = await loadScope(ctx.repo);
  const settings = await ctx.repo.getSettings();
  return {
    schoolName: settings?.schoolName ?? "Oakridge Academy",
    academicYear: settings?.academicYear ?? "",
    termLabel: settings?.termLabel ?? "",
    profiles: scope.users.filter((user2) => user2.listedInDemo).map((user2) => ({
      id: user2.id,
      displayName: user2.displayName,
      role: user2.role,
      status: user2.status,
      initials: user2.initials,
      subtitle: subtitle(user2, scope)
    }))
  };
}
async function resetDemo(ctx) {
  const actor = me(ctx);
  await ctx.repo.reset();
  await recordAudit(ctx.repo, actor.id, "demo.reset", "school", "school", {
    note: "Demo data replaced from the seed plan. No external messages were sent."
  });
  return {
    ok: true,
    message: "Demo data was reset. No email or SMS was sent.",
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function currentUser(ctx) {
  const actor = me(ctx);
  const scope = await loadScope(ctx.repo);
  const settings = await ctx.repo.getSettings();
  const notifications = await ctx.repo.listNotifications();
  const children = actor.role === "parent" ? activeLinks(scope, actor.id).map((link) => {
    const student = assertStudent(scope, link.studentId);
    return {
      ...publicUser(student),
      className: classOf(scope, student.classId)?.name ?? "",
      relationship: link.relationship
    };
  }) : [];
  const classIds = visibleClassIds(actor, scope);
  const classes2 = scope.classes.filter((room) => classIds === "all" || classIds.includes(room.id)).map((room) => ({ id: room.id, name: room.name, room: room.room, gradeLabel: room.gradeLabel }));
  return {
    user: { ...publicUser(actor), email: actor.email, preferences: actor.preferences, listedInDemo: actor.listedInDemo },
    school: settings,
    children,
    classes: classes2,
    unread: notifications.filter((item) => item.userId === actor.id && !item.readAt).length,
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function savePreferences(ctx) {
  const actor = me(ctx);
  const body = preferencesSchema.parse(await readJson(ctx.request));
  const next = {
    ...actor,
    preferences: { timeStyle: body.timeStyle },
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.updateUser(next);
  return { preferences: next.preferences };
}
async function dashboard(ctx) {
  const actor = me(ctx);
  const scope = await loadScope(ctx.repo);
  const settings = await ctx.repo.getSettings();
  const today = todayUtc();
  const school = settings;
  if (actor.role === "teacher") return teacherDashboard(ctx.repo, actor, scope, school, today);
  if (actor.role === "student") return studentDashboard(ctx.repo, actor, scope, school, today);
  if (actor.role === "parent") return parentDashboard(ctx, actor, scope, school, today);
  if (actor.role === "principal") return principalDashboard(ctx.repo, actor, scope, school, today);
  return adminDashboard(ctx.repo, actor, scope, school);
}
async function teacherDashboard(repo, actor, scope, school, today) {
  const classIds = scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId);
  const attendance = (await repo.listAttendance()).filter((row) => classIds.includes(row.classId) && row.date === today);
  const homework = await repo.listHomework();
  const statuses = await repo.listHomeworkStatuses();
  const comments = await repo.listComments();
  const notes = await repo.listNotes();
  const meetings = await repo.listMeetings();
  const classes2 = classIds.map((classId) => {
    const room = classOf(scope, classId);
    const students = studentsInClass(scope, classId);
    const marked = new Set(attendance.filter((row) => row.classId === classId).map((row) => row.studentId));
    const unmarkedStudents = students.filter((student) => !marked.has(student.id));
    return {
      id: classId,
      name: room?.name ?? classId,
      room: room?.room ?? "",
      studentCount: students.length,
      unmarked: unmarkedStudents.length,
      unmarkedStudents: unmarkedStudents.map((student) => ({ id: student.id, displayName: student.displayName }))
    };
  });
  const rosterIds = new Set(classes2.flatMap((room) => studentsInClass(scope, room.id).map((student) => student.id)));
  const summary = countAttendance(attendance, rosterIds.size);
  const cards = homework.filter((item) => classIds.includes(item.classId) && item.lifecycle !== "archived").map((item) => cardFor(item, scope, statuses, comments, "", actor)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const questions = classIds.flatMap(
    (classId) => homework.filter((item) => item.classId === classId).flatMap(
      (item) => openThreads(comments, scope, item.id).map((thread) => ({
        homeworkId: item.id,
        homeworkTitle: item.title,
        ...thread
      }))
    )
  );
  return {
    role: "teacher",
    viewer: publicUser(actor),
    school,
    today,
    classes: classes2,
    attendance: summary,
    homework: cards,
    openQuestions: questions,
    meetings: meetings.filter((item) => item.teacherId === actor.id).map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    recentNotes: notes.filter((item) => classIds.includes(item.classId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((item) => noteDto(item, scope)),
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function studentDashboard(repo, actor, scope, school, today) {
  const room = classOf(scope, actor.classId);
  const attendance = (await repo.listAttendance()).filter((row) => row.studentId === actor.id);
  const homework = await repo.listHomework();
  const statuses = await repo.listHomeworkStatuses();
  const comments = await repo.listComments();
  const notes = (await repo.listNotes()).filter((item) => item.studentId === actor.id);
  const meetings = (await repo.listMeetings()).filter((item) => item.studentId === actor.id);
  const announcements = (await repo.listAnnouncements()).filter((item) => canSeeAnnouncement(actor, item, scope));
  const cards = homework.filter((item) => item.classId === actor.classId && item.lifecycle !== "draft").map((item) => cardFor(item, scope, statuses, comments, actor.id, actor)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return {
    role: "student",
    viewer: publicUser(actor),
    school,
    today,
    classRoom: room ?? null,
    attendanceToday: attendance.find((row) => row.date === today) ?? null,
    attendanceHistory: attendance.sort((a, b) => b.date.localeCompare(a.date)),
    homework: cards,
    notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => noteDto(item, scope)),
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    announcements: announcements.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((item) => announcementDto(item, scope, [])),
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function parentDashboard(ctx, actor, scope, school, today) {
  const child = assertStudent(scope, focusStudentId(actor, scope, ctx.url.searchParams.get("studentId") ?? ""));
  const children = activeLinks(scope, actor.id).map((link) => {
    const student = assertStudent(scope, link.studentId);
    return { ...publicUser(student), className: classOf(scope, student.classId)?.name ?? "", relationship: link.relationship };
  });
  const attendance = (await ctx.repo.listAttendance()).filter((row) => row.studentId === child.id);
  const homework = await ctx.repo.listHomework();
  const statuses = await ctx.repo.listHomeworkStatuses();
  const comments = await ctx.repo.listComments();
  const notes = (await ctx.repo.listNotes()).filter((item) => item.studentId === child.id);
  const meetings = (await ctx.repo.listMeetings()).filter((item) => item.parentId === actor.id && item.studentId === child.id);
  const announcements = (await ctx.repo.listAnnouncements()).filter((item) => canSeeAnnouncement(actor, item, scope));
  const acks = await ctx.repo.listAcks();
  return {
    role: "parent",
    viewer: publicUser(actor),
    school,
    today,
    children,
    child: { ...publicUser(child), className: classOf(scope, child.classId)?.name ?? "" },
    classRoom: classOf(scope, child.classId) ?? null,
    attendanceToday: attendance.find((row) => row.date === today) ?? null,
    homework: homework.filter((item) => item.classId === child.classId && item.lifecycle !== "draft").map((item) => cardFor(item, scope, statuses, comments, child.id, actor)).sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => noteDto(item, scope)),
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    announcements: announcements.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((item) => announcementDto(item, scope, acks.filter((ack) => ack.userId === actor.id && ack.studentId === child.id))),
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function principalDashboard(repo, actor, scope, school, today) {
  const students = scope.users.filter((user2) => user2.role === "student" && user2.status === "active");
  const attendance = (await repo.listAttendance()).filter((row) => row.date === today);
  const byClass = scope.classes.map((room) => {
    const roster = studentsInClass(scope, room.id);
    const rows = attendance.filter((row) => row.classId === room.id);
    return { classId: room.id, name: room.name, room: room.room, ...countAttendance(rows, roster.length) };
  });
  const summary = byClass.reduce(
    (total, row) => ({
      present: total.present + row.present,
      absent: total.absent + row.absent,
      late: total.late + row.late,
      excused: total.excused + row.excused,
      unmarked: total.unmarked + row.unmarked,
      total: total.total + row.total
    }),
    { present: 0, absent: 0, late: 0, excused: 0, unmarked: 0, total: 0 }
  );
  const homework = (await repo.listHomework()).filter((item) => item.lifecycle === "published");
  const statuses = await repo.listHomeworkStatuses();
  const publishedIds = new Set(homework.map((item) => item.id));
  const relevant = statuses.filter((row) => publishedIds.has(row.homeworkId));
  const notes = await repo.listNotes();
  const meetings = await repo.listMeetings();
  const announcements = await repo.listAnnouncements();
  return {
    role: "principal",
    viewer: publicUser(actor),
    school,
    today,
    counts: {
      students: students.length,
      classes: scope.classes.length,
      teachers: scope.users.filter((user2) => user2.role === "teacher" && user2.status === "active").length,
      parents: scope.users.filter((user2) => user2.role === "parent" && user2.status === "active").length
    },
    attendance: summary,
    byClass,
    homeworkCompletion: {
      published: homework.length,
      complete: relevant.filter((row) => row.state === "complete").length,
      total: relevant.length
    },
    meetings: meetings.map((item) => meetingDto(item, scope)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    recentNotes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((item) => noteDto(item, scope)),
    announcements: announcements.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((item) => announcementDto(item, scope, [])),
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function adminDashboard(repo, actor, scope, school) {
  const audit = await repo.listAudit();
  const pendingUsers = scope.users.filter((user2) => user2.status === "pending").map(publicUser);
  const reviewLinks = scope.links.filter((link) => link.status === "needs_review").map((link) => ({
    ...link,
    parentName: nameOf(scope, link.parentId),
    studentName: nameOf(scope, link.studentId)
  }));
  return {
    role: "admin",
    viewer: publicUser(actor),
    school,
    counts: {
      users: scope.users.length,
      students: scope.users.filter((user2) => user2.role === "student").length,
      teachers: scope.users.filter((user2) => user2.role === "teacher").length,
      parents: scope.users.filter((user2) => user2.role === "parent").length,
      classes: scope.classes.length,
      pending: pendingUsers.length,
      linksToReview: reviewLinks.length
    },
    pendingUsers,
    reviewLinks,
    recentAudit: audit.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((event) => ({ ...event, actorName: nameOf(scope, event.actorId) })),
    deliveryLabel: SIMULATED_DELIVERY
  };
}
function countAttendance(rows, total) {
  const present = rows.filter((row) => row.status === "present").length;
  const absent = rows.filter((row) => row.status === "absent").length;
  const late2 = rows.filter((row) => row.status === "late").length;
  const excused = rows.filter((row) => row.status === "excused").length;
  return { present, absent, late: late2, excused, unmarked: Math.max(0, total - rows.length), total };
}
function noteDto(note, scope) {
  return {
    ...note,
    studentName: nameOf(scope, note.studentId),
    teacherName: nameOf(scope, note.teacherId),
    className: classOf(scope, note.classId)?.name ?? ""
  };
}
function meetingDto(meeting, scope) {
  return {
    ...meeting,
    studentName: nameOf(scope, meeting.studentId),
    parentName: nameOf(scope, meeting.parentId),
    teacherName: nameOf(scope, meeting.teacherId),
    schedulerName: nameOf(scope, meeting.scheduledBy)
  };
}
function announcementDto(announcement, scope, acks) {
  const ack = acks.find((item) => item.announcementId === announcement.id) ?? null;
  return {
    ...announcement,
    authorName: nameOf(scope, announcement.authorId),
    className: announcement.classId ? classOf(scope, announcement.classId)?.name ?? "" : "Whole school",
    acknowledged: Boolean(ack),
    acknowledgment: ack
  };
}
async function classes(ctx) {
  const actor = me(ctx);
  const scope = await loadScope(ctx.repo);
  const allowed = visibleClassIds(actor, scope);
  const items = scope.classes.filter((room) => actor.role === "admin" || allowed === "all" || allowed.includes(room.id)).map((room) => ({
    ...room,
    leadTeacherName: nameOf(scope, room.leadTeacherId),
    studentCount: studentsInClass(scope, room.id).length,
    teachers: scope.assignments.filter((row) => row.classId === room.id).map((row) => ({ ...row, teacherName: nameOf(scope, row.teacherId) }))
  }));
  return { items };
}
async function homeworkList(ctx) {
  const actor = me(ctx);
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts do not view homework.");
  const scope = await loadScope(ctx.repo);
  const studentId = focusStudentId(actor, scope, ctx.url.searchParams.get("studentId") ?? "");
  const query = ctx.url.searchParams.get("q") ?? "";
  const subject = ctx.url.searchParams.get("subject") ?? "";
  const lifecycle = ctx.url.searchParams.get("lifecycle") ?? "";
  const state = ctx.url.searchParams.get("state") ?? "";
  const classId = ctx.url.searchParams.get("classId") ?? "";
  const [homework, statuses, comments] = await Promise.all([
    ctx.repo.listHomework(),
    ctx.repo.listHomeworkStatuses(),
    ctx.repo.listComments()
  ]);
  const items = homework.filter((item) => homeworkVisible(actor, item, scope, studentId)).filter((item) => !classId || item.classId === classId).filter((item) => !subject || item.subject === subject).filter((item) => !lifecycle || item.lifecycle === lifecycle).filter((item) => !query || foldIncludes(`${item.title} ${item.subject} ${item.instructions}`, query)).map((item) => cardFor(item, scope, statuses, comments, studentId, actor)).filter((item) => !state || actor.role === "teacher" || actor.role === "principal" || item.myState === state).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return { items, studentId: studentId || null };
}
async function homeworkDetail(ctx) {
  const actor = me(ctx);
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts do not view homework.");
  const scope = await loadScope(ctx.repo);
  const homework = await ctx.repo.getHomework(ctx.params.id);
  if (!homework) throw new HttpError(404, "not_found", "That homework item was not found.");
  const requested = ctx.url.searchParams.get("studentId") ?? "";
  const studentId = actor.role === "student" || actor.role === "parent" ? focusStudentId(actor, scope, requested) : requested;
  if (!homeworkVisible(actor, homework, scope, studentId || actor.id)) {
    throw new HttpError(403, "forbidden", "You cannot view this homework item.");
  }
  const [statuses, comments] = await Promise.all([ctx.repo.listHomeworkStatuses(), ctx.repo.listComments()]);
  const card = cardFor(homework, scope, statuses, comments, studentId, actor);
  const showRoster = actor.role === "teacher" || actor.role === "principal";
  const roster = showRoster ? statuses.filter((row) => row.homeworkId === homework.id).map((row) => ({
    ...row,
    studentName: nameOf(scope, row.studentId)
  })) : null;
  let thread = null;
  if (studentId) {
    const student = assertStudent(scope, studentId);
    if (!canReadThread(actor, student, scope)) {
      if (actor.role !== "principal") throw new HttpError(403, "forbidden", "You cannot read this private thread.");
    } else {
      thread = comments.filter((row) => row.homeworkId === homework.id && row.studentId === studentId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((row) => ({
        ...row,
        authorName: nameOf(scope, row.authorId),
        authorRole: scope.users.find((user2) => user2.id === row.authorId)?.role ?? "student"
      }));
    }
  }
  const imageDataUrl = homework.hasImage ? await ctx.repo.readAttachment(homework.id) : null;
  return { homework: card, imageDataUrl, statuses: roster, comments: thread, studentId: studentId || null, deliveryLabel: SIMULATED_DELIVERY };
}
async function homeworkCreate(ctx) {
  const actor = me(ctx);
  const body = homeworkCreateSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  if (actor.role !== "teacher" || !teaches(scope, actor.id, body.classId)) {
    throw new HttpError(403, "forbidden", "You can only post homework to a class assigned to you.");
  }
  const image = parseOptionalImage(body.imageDataUrl, body.imageName);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const homework = {
    id: crypto.randomUUID(),
    classId: body.classId,
    teacherId: actor.id,
    subject: body.subject,
    title: body.title,
    instructions: body.instructions,
    dueAt: body.dueAt,
    lifecycle: body.lifecycle,
    hasImage: Boolean(image),
    imageName: image?.name ?? null,
    imageMime: image?.mime ?? null,
    imageBytes: image?.bytes ?? null,
    createdAt: now,
    updatedAt: now
  };
  await ctx.repo.insertHomework(homework);
  if (image) await ctx.repo.saveAttachment(homework.id, image.dataUrl);
  const students = studentsInClass(scope, body.classId);
  for (const student of students) {
    await ctx.repo.upsertHomeworkStatus({
      id: crypto.randomUUID(),
      homeworkId: homework.id,
      studentId: student.id,
      state: "pending",
      completedAt: null,
      flagReason: null,
      updatedAt: now
    });
    if (homework.lifecycle === "published") {
      await pushNotice(ctx.repo, {
        userId: student.id,
        kind: "homework",
        title: `New homework: ${homework.title}`,
        body: `${homework.subject} is on your diary. No email or SMS was sent.`,
        href: `/homework/${homework.id}`
      });
      for (const parentId of activeGuardianIds(scope, student.id)) {
        await pushNotice(ctx.repo, {
          userId: parentId,
          kind: "homework",
          title: `Homework for ${student.displayName}`,
          body: `${homework.title} was posted. No email or SMS was sent.`,
          href: `/homework/${homework.id}?studentId=${student.id}`
        });
      }
    }
  }
  return { id: homework.id, deliveryLabel: SIMULATED_DELIVERY };
}
async function homeworkPatch(ctx) {
  const actor = me(ctx);
  const body = homeworkPatchSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const existing = await ctx.repo.getHomework(ctx.params.id);
  if (!existing) throw new HttpError(404, "not_found", "That homework item was not found.");
  if (actor.role !== "teacher" || existing.teacherId !== actor.id || !teaches(scope, actor.id, existing.classId)) {
    throw new HttpError(403, "forbidden", "You can only edit homework you posted for your class.");
  }
  const image = parseOptionalImage(body.imageDataUrl, body.imageName);
  const next = {
    ...existing,
    subject: body.subject ?? existing.subject,
    title: body.title ?? existing.title,
    instructions: body.instructions ?? existing.instructions,
    dueAt: body.dueAt ?? existing.dueAt,
    lifecycle: body.lifecycle ?? existing.lifecycle,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (image === null) {
    next.hasImage = false;
    next.imageName = null;
    next.imageMime = null;
    next.imageBytes = null;
    await ctx.repo.saveAttachment(existing.id, null);
  } else if (image) {
    next.hasImage = true;
    next.imageName = image.name;
    next.imageMime = image.mime;
    next.imageBytes = image.bytes;
    await ctx.repo.saveAttachment(existing.id, image.dataUrl);
  }
  await ctx.repo.updateHomework(next);
  return { id: next.id };
}
async function homeworkComplete(ctx) {
  const actor = me(ctx);
  if (actor.role !== "student") throw new HttpError(403, "forbidden", "Only the student can mark this homework complete.");
  const homework = await ctx.repo.getHomework(ctx.params.id);
  if (!homework || homework.classId !== actor.classId || homework.lifecycle === "draft") {
    throw new HttpError(404, "not_found", "That homework item was not found.");
  }
  const statuses = await ctx.repo.listHomeworkStatuses();
  const existing = statuses.find((row) => row.homeworkId === homework.id && row.studentId === actor.id);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await ctx.repo.upsertHomeworkStatus({
    id: existing?.id ?? crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: actor.id,
    state: "complete",
    completedAt: now,
    flagReason: null,
    updatedAt: now
  });
  await pushNotice(ctx.repo, {
    userId: homework.teacherId,
    kind: "homework",
    title: `${actor.displayName} marked homework complete`,
    body: `${homework.title}. No email or SMS was sent.`,
    href: `/homework/${homework.id}?studentId=${actor.id}`
  });
  return { state: "complete", deliveryLabel: SIMULATED_DELIVERY };
}
async function homeworkFlag(ctx) {
  const actor = me(ctx);
  const body = flagSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const homework = await ctx.repo.getHomework(ctx.params.id);
  if (!homework) throw new HttpError(404, "not_found", "That homework item was not found.");
  if (actor.role !== "teacher" || !teaches(scope, actor.id, homework.classId)) {
    throw new HttpError(403, "forbidden", "Only the assigned teacher can flag this work.");
  }
  const student = assertStudent(scope, body.studentId);
  if (student.classId !== homework.classId) throw new HttpError(400, "validation", "That student is not in this class.");
  const statuses = await ctx.repo.listHomeworkStatuses();
  const existing = statuses.find((row) => row.homeworkId === homework.id && row.studentId === student.id);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await ctx.repo.upsertHomeworkStatus({
    id: existing?.id ?? crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: student.id,
    state: "flagged",
    completedAt: existing?.completedAt ?? null,
    flagReason: body.reason,
    updatedAt: now
  });
  await pushNotice(ctx.repo, {
    userId: student.id,
    kind: "homework",
    title: "Homework needs another look",
    body: `${homework.title}: ${body.reason} No email or SMS was sent.`,
    href: `/homework/${homework.id}`
  });
  for (const parentId of activeGuardianIds(scope, student.id)) {
    await pushNotice(ctx.repo, {
      userId: parentId,
      kind: "homework",
      title: `Follow-up for ${student.displayName}`,
      body: `${homework.title} was flagged. No email or SMS was sent.`,
      href: `/homework/${homework.id}?studentId=${student.id}`
    });
  }
  return { state: "flagged", deliveryLabel: SIMULATED_DELIVERY };
}
async function commentsCreate(ctx) {
  const actor = me(ctx);
  const body = commentSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const homework = await ctx.repo.getHomework(ctx.params.id);
  if (!homework || homework.lifecycle === "draft") throw new HttpError(404, "not_found", "That homework item was not found.");
  const student = assertStudent(scope, actor.role === "student" ? actor.id : body.studentId);
  if (actor.role === "student" && body.studentId !== actor.id) {
    throw new HttpError(403, "forbidden", "You can only ask about your own homework.");
  }
  if (actor.role === "parent" || actor.role === "admin" || actor.role === "principal") {
    throw new HttpError(403, "forbidden", "Only the student and the assigned teacher can write in this thread.");
  }
  if (!canReadThread(actor, student, scope) || student.classId !== homework.classId) {
    throw new HttpError(403, "forbidden", "You cannot write in this private thread.");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const comment = {
    id: crypto.randomUUID(),
    homeworkId: homework.id,
    studentId: student.id,
    authorId: actor.id,
    body: body.body,
    createdAt: now
  };
  await ctx.repo.insertComment(comment);
  if (actor.role === "student") {
    await pushNotice(ctx.repo, {
      userId: homework.teacherId,
      kind: "homework_question",
      title: `Question from ${actor.displayName}`,
      body: `${homework.title}. No email or SMS was sent.`,
      href: `/homework/${homework.id}?studentId=${student.id}`
    });
  } else {
    await pushNotice(ctx.repo, {
      userId: student.id,
      kind: "homework_reply",
      title: `${actor.displayName} replied`,
      body: `${homework.title}. No email or SMS was sent.`,
      href: `/homework/${homework.id}`
    });
    for (const parentId of activeGuardianIds(scope, student.id)) {
      await pushNotice(ctx.repo, {
        userId: parentId,
        kind: "homework_reply",
        title: `Reply about ${student.displayName}'s homework`,
        body: `${homework.title}. No email or SMS was sent.`,
        href: `/homework/${homework.id}?studentId=${student.id}`
      });
    }
  }
  return { id: comment.id, deliveryLabel: SIMULATED_DELIVERY };
}
async function attendanceList(ctx) {
  const actor = me(ctx);
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts cannot view attendance.");
  const scope = await loadScope(ctx.repo);
  const classId = ctx.url.searchParams.get("classId") ?? "";
  const date = ctx.url.searchParams.get("date") ?? todayUtc();
  const studentId = ctx.url.searchParams.get("studentId") ?? "";
  const all = await ctx.repo.listAttendance();
  if (actor.role === "teacher" || actor.role === "principal") {
    if (actor.role === "teacher") {
      if (!classId || !teaches(scope, actor.id, classId)) {
        throw new HttpError(403, "forbidden", "You can only open attendance for your assigned classes.");
      }
    }
    const roomId = classId || (actor.role === "principal" ? scope.classes[0]?.id ?? "" : "");
    if (!roomId) return { mode: "roster", date, students: [], summary: countAttendance([], 0) };
    const room = classOf(scope, roomId);
    if (!room) throw new HttpError(404, "not_found", "That class was not found.");
    if (actor.role === "principal" && classId && !room) throw new HttpError(404, "not_found", "That class was not found.");
    const students = studentsInClass(scope, roomId);
    const rows = all.filter((row) => row.classId === roomId && row.date === date);
    return {
      mode: "roster",
      date,
      classId: roomId,
      className: room.name,
      room: room.room,
      summary: countAttendance(rows, students.length),
      students: students.map((student2) => {
        const record = rows.find((row) => row.studentId === student2.id) ?? null;
        return {
          studentId: student2.id,
          displayName: student2.displayName,
          initials: student2.initials,
          studentNumber: student2.studentNumber,
          status: record?.status ?? null,
          note: record?.note ?? "",
          guardians: scope.links.filter((link) => link.studentId === student2.id && link.status === "active").map((link) => ({ name: nameOf(scope, link.parentId), relationship: link.relationship }))
        };
      }),
      deliveryLabel: SIMULATED_DELIVERY
    };
  }
  const focus = focusStudentId(actor, scope, studentId);
  const student = assertStudent(scope, focus);
  assertCanReadStudent(actor, student, scope);
  const items = all.filter((row) => row.studentId === student.id).filter((row) => !classId || row.classId === classId).sort((a, b) => b.date.localeCompare(a.date)).map((row) => ({ ...row, className: classOf(scope, row.classId)?.name ?? "", recorderName: nameOf(scope, row.recordedBy) }));
  return {
    mode: "history",
    student: publicUser(student),
    items,
    today: items.find((row) => row.date === todayUtc()) ?? null,
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function attendanceSave(ctx) {
  const actor = me(ctx);
  const body = attendanceSaveSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  assertCanWriteAttendance(actor, body.classId, scope);
  const allowed = new Set(studentsInClass(scope, body.classId).map((student) => student.id));
  const existing = (await ctx.repo.listAttendance()).filter((row) => row.classId === body.classId && row.date === body.date);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const alerted = [];
  for (const record of body.records) {
    if (!allowed.has(record.studentId)) {
      throw new HttpError(400, "validation", "Every student must belong to the selected class.");
    }
    const previous = existing.find((row) => row.studentId === record.studentId);
    await ctx.repo.upsertAttendance({
      id: previous?.id ?? crypto.randomUUID(),
      classId: body.classId,
      studentId: record.studentId,
      date: body.date,
      status: record.status,
      note: record.note ?? null,
      recordedBy: actor.id,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now
    });
    const changed = !previous || previous.status !== record.status;
    if (changed && (record.status === "absent" || record.status === "late")) {
      const student = assertStudent(scope, record.studentId);
      for (const parentId of activeGuardianIds(scope, student.id)) {
        await pushNotice(ctx.repo, {
          userId: parentId,
          kind: "attendance",
          title: `${student.displayName} was marked ${record.status}`,
          body: `${classOf(scope, body.classId)?.name ?? "Class"} \xB7 ${body.date}. No email or SMS was sent.`,
          href: `/attendance?studentId=${student.id}`
        });
        alerted.push(parentId);
      }
    }
  }
  await recordAudit(ctx.repo, actor.id, "attendance.save", "attendance", body.classId, {
    date: body.date,
    count: body.records.length,
    alertedGuardians: alerted.length,
    delivery: SIMULATED_DELIVERY
  });
  return {
    saved: body.records.length,
    guardiansNotified: alerted.length,
    deliveryLabel: SIMULATED_DELIVERY,
    message: "Attendance saved. Guardian notices were stored in the app. No email or SMS was sent."
  };
}
async function progressList(ctx) {
  const actor = me(ctx);
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts cannot view progress notes.");
  const scope = await loadScope(ctx.repo);
  const requested = ctx.url.searchParams.get("studentId") ?? "";
  const query = ctx.url.searchParams.get("q") ?? "";
  let notes = await ctx.repo.listNotes();
  if (actor.role === "student" || actor.role === "parent") {
    const studentId = focusStudentId(actor, scope, requested);
    notes = notes.filter((note) => note.studentId === studentId);
  } else if (requested) {
    const student = assertStudent(scope, requested);
    assertCanReadStudent(actor, student, scope);
    notes = notes.filter((note) => note.studentId === requested);
  } else if (actor.role === "teacher") {
    const classIds = new Set(scope.assignments.filter((row) => row.teacherId === actor.id).map((row) => row.classId));
    notes = notes.filter((note) => classIds.has(note.classId));
  }
  const items = notes.map((note) => noteDto(note, scope)).filter((note) => !query || foldIncludes(`${note.subject} ${note.body} ${note.studentName}`, query)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items };
}
async function progressDetail(ctx) {
  const actor = me(ctx);
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts cannot view progress notes.");
  const note = await ctx.repo.getNote(ctx.params.id);
  if (!note) throw new HttpError(404, "not_found", "That progress note was not found.");
  const scope = await loadScope(ctx.repo);
  const student = assertStudent(scope, note.studentId);
  assertCanReadStudent(actor, student, scope);
  return { note: noteDto(note, scope) };
}
async function progressCreate(ctx) {
  const actor = me(ctx);
  const body = progressCreateSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  if (actor.role !== "teacher") throw new HttpError(403, "forbidden", "Only a teacher can write a progress note.");
  const student = assertStudent(scope, body.studentId);
  if (!student.classId || !teaches(scope, actor.id, student.classId)) {
    throw new HttpError(403, "forbidden", "You can only write notes for students in your classes.");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const note = {
    id: crypto.randomUUID(),
    studentId: student.id,
    teacherId: actor.id,
    classId: student.classId,
    subject: body.subject,
    body: body.body,
    createdAt: now,
    updatedAt: now
  };
  await ctx.repo.insertNote(note);
  await pushNotice(ctx.repo, {
    userId: student.id,
    kind: "progress",
    title: "New progress note",
    body: `${body.subject}. No email or SMS was sent.`,
    href: `/progress/${note.id}`
  });
  for (const parentId of activeGuardianIds(scope, student.id)) {
    await pushNotice(ctx.repo, {
      userId: parentId,
      kind: "progress",
      title: `Note about ${student.displayName}`,
      body: `${body.subject}. No email or SMS was sent.`,
      href: `/progress/${note.id}`
    });
  }
  return { id: note.id, deliveryLabel: SIMULATED_DELIVERY };
}
async function progressPatch(ctx) {
  const actor = me(ctx);
  const body = progressPatchSchema.parse(await readJson(ctx.request));
  const note = await ctx.repo.getNote(ctx.params.id);
  if (!note) throw new HttpError(404, "not_found", "That progress note was not found.");
  if (actor.role !== "teacher" || note.teacherId !== actor.id) {
    throw new HttpError(403, "forbidden", "Only the teacher who wrote this note can edit it.");
  }
  const next = {
    ...note,
    subject: body.subject ?? note.subject,
    body: body.body ?? note.body,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.updateNote(next);
  return { id: next.id };
}
async function meetingsList(ctx) {
  const actor = me(ctx);
  const scope = await loadScope(ctx.repo);
  const query = ctx.url.searchParams.get("q") ?? "";
  const status = ctx.url.searchParams.get("status") ?? "";
  const studentId = ctx.url.searchParams.get("studentId") ?? "";
  let meetings = await ctx.repo.listMeetings();
  if (actor.role === "admin") throw new HttpError(403, "forbidden", "Admin accounts do not manage meetings.");
  if (actor.role === "teacher") meetings = meetings.filter((item) => item.teacherId === actor.id);
  if (actor.role === "parent") meetings = meetings.filter((item) => item.parentId === actor.id);
  if (actor.role === "student") meetings = meetings.filter((item) => item.studentId === actor.id);
  if (studentId) {
    if (actor.role === "parent" || actor.role === "student") assertCanReadStudent(actor, assertStudent(scope, studentId), scope);
    meetings = meetings.filter((item) => item.studentId === studentId);
  }
  const items = meetings.map((item) => meetingDto(item, scope)).filter((item) => !status || item.response === status).filter((item) => !query || foldIncludes(`${item.title} ${item.agenda} ${item.studentName} ${item.teacherName}`, query)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return { items, deliveryLabel: SIMULATED_DELIVERY };
}
async function meetingsCreate(ctx) {
  const actor = me(ctx);
  const body = meetingCreateSchema.parse(await readJson(ctx.request));
  if (new Date(body.endsAt).getTime() <= new Date(body.startsAt).getTime()) {
    throw new HttpError(400, "validation", "The end time must be after the start time.");
  }
  const scope = await loadScope(ctx.repo);
  const student = assertStudent(scope, body.studentId);
  const parent = scope.users.find((user2) => user2.id === body.parentId);
  const teacher = scope.users.find((user2) => user2.id === body.teacherId);
  if (!parent || parent.role !== "parent" || parent.status !== "active") {
    throw new HttpError(400, "validation", "Choose an active parent account.");
  }
  if (!teacher || teacher.role !== "teacher" || teacher.status !== "active") {
    throw new HttpError(400, "validation", "Choose an active teacher.");
  }
  if (!student.classId || !teaches(scope, teacher.id, student.classId)) {
    throw new HttpError(400, "validation", "That teacher is not assigned to the student\u2019s class.");
  }
  if (!activeLinks(scope, parent.id).some((link) => link.studentId === student.id)) {
    throw new HttpError(400, "validation", "That parent is not actively linked to the student.");
  }
  if (actor.role === "teacher") {
    if (actor.id !== teacher.id || !teaches(scope, actor.id, student.classId)) {
      throw new HttpError(403, "forbidden", "You can only schedule meetings for your own classes.");
    }
  } else if (actor.role !== "principal") {
    throw new HttpError(403, "forbidden", "Only the principal or the assigned teacher can schedule a meeting.");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const meeting = {
    id: crypto.randomUUID(),
    title: body.title,
    studentId: student.id,
    parentId: parent.id,
    teacherId: teacher.id,
    scheduledBy: actor.id,
    startsAt: body.startsAt,
    endsAt: body.endsAt,
    location: body.location,
    agenda: body.agenda,
    response: "pending",
    createdAt: now,
    updatedAt: now
  };
  await ctx.repo.insertMeeting(meeting);
  await pushNotice(ctx.repo, {
    userId: parent.id,
    kind: "meeting",
    title: `Meeting invitation: ${meeting.title}`,
    body: `For ${student.displayName}. Accept or decline in Meetings. No email or SMS was sent.`,
    href: "/meetings"
  });
  if (teacher.id !== actor.id) {
    await pushNotice(ctx.repo, {
      userId: teacher.id,
      kind: "meeting",
      title: `Meeting scheduled: ${meeting.title}`,
      body: `${student.displayName}. No email or SMS was sent.`,
      href: "/meetings"
    });
  }
  return { id: meeting.id, deliveryLabel: SIMULATED_DELIVERY, message: "Invitation stored in the app. No email or SMS was sent." };
}
async function meetingsRespond(ctx) {
  const actor = me(ctx);
  const body = meetingRespondSchema.parse(await readJson(ctx.request));
  const meeting = await ctx.repo.getMeeting(ctx.params.id);
  if (!meeting) throw new HttpError(404, "not_found", "That meeting was not found.");
  if (actor.role !== "parent" || meeting.parentId !== actor.id) {
    throw new HttpError(403, "forbidden", "Only the invited parent can accept or decline.");
  }
  const next = { ...meeting, response: body.decision, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  await ctx.repo.updateMeeting(next);
  const label = body.decision === "accepted" ? "accepted" : "declined";
  for (const userId of /* @__PURE__ */ new Set([meeting.teacherId, meeting.scheduledBy])) {
    if (userId === actor.id) continue;
    await pushNotice(ctx.repo, {
      userId,
      kind: "meeting",
      title: `Meeting ${label}`,
      body: `${actor.displayName} ${label} \u201C${meeting.title}\u201D. No email or SMS was sent.`,
      href: "/meetings"
    });
  }
  return { response: next.response, deliveryLabel: SIMULATED_DELIVERY };
}
async function announcementsList(ctx) {
  const actor = me(ctx);
  const scope = await loadScope(ctx.repo);
  const query = ctx.url.searchParams.get("q") ?? "";
  const scopeFilter = ctx.url.searchParams.get("scope") ?? "";
  const studentId = actor.role === "parent" ? focusStudentId(actor, scope, ctx.url.searchParams.get("studentId") ?? "") : actor.role === "student" ? actor.id : ctx.url.searchParams.get("studentId") ?? "";
  const acks = await ctx.repo.listAcks();
  const mine = acks.filter((ack) => ack.userId === actor.id && (!studentId || ack.studentId === studentId));
  const items = (await ctx.repo.listAnnouncements()).filter((item) => canSeeAnnouncement(actor, item, scope)).filter((item) => {
    if (actor.role !== "parent" || !studentId || item.scope !== "class") return true;
    return item.classId === scope.users.find((user2) => user2.id === studentId)?.classId;
  }).filter((item) => !scopeFilter || item.scope === scopeFilter).map((item) => announcementDto(item, scope, mine)).filter((item) => !query || foldIncludes(`${item.title} ${item.body} ${item.authorName}`, query)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items, studentId: studentId || null, deliveryLabel: SIMULATED_DELIVERY };
}
async function announcementsCreate(ctx) {
  const actor = me(ctx);
  const body = announcementCreateSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  if (body.scope === "school") {
    if (actor.role !== "principal") throw new HttpError(403, "forbidden", "Only the principal can publish a school announcement.");
  } else {
    if (!body.classId) throw new HttpError(400, "validation", "Choose a class for this announcement.");
    if (actor.role === "teacher" && !teaches(scope, actor.id, body.classId)) {
      throw new HttpError(403, "forbidden", "You can only publish announcements for your classes.");
    } else if (actor.role !== "teacher" && actor.role !== "principal") {
      throw new HttpError(403, "forbidden", "You cannot publish announcements.");
    }
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const announcement = {
    id: crypto.randomUUID(),
    scope: body.scope,
    classId: body.scope === "class" ? body.classId ?? null : null,
    authorId: actor.id,
    title: body.title,
    body: body.body,
    requiresAck: Boolean(body.requiresAck) && actor.role === "principal",
    createdAt: now,
    updatedAt: now
  };
  await ctx.repo.insertAnnouncement(announcement);
  const recipients = /* @__PURE__ */ new Set();
  if (announcement.scope === "school") {
    for (const user2 of scope.users) {
      if (user2.id !== actor.id && user2.status === "active" && user2.role !== "admin") recipients.add(user2.id);
    }
  } else if (announcement.classId) {
    for (const student of studentsInClass(scope, announcement.classId)) {
      recipients.add(student.id);
      for (const parentId of activeGuardianIds(scope, student.id)) recipients.add(parentId);
    }
  }
  for (const userId of recipients) {
    await pushNotice(ctx.repo, {
      userId,
      kind: "announcement",
      title: announcement.title,
      body: "A new announcement is in the diary. No email or SMS was sent.",
      href: "/announcements"
    });
  }
  return { id: announcement.id, notified: recipients.size, deliveryLabel: SIMULATED_DELIVERY };
}
async function announcementsAck(ctx) {
  const actor = me(ctx);
  const body = acknowledgeSchema.parse(await readJson(ctx.request));
  if (actor.role !== "parent") throw new HttpError(403, "forbidden", "A linked parent acknowledges this notice.");
  const announcement = await ctx.repo.getAnnouncement(ctx.params.id);
  if (!announcement) throw new HttpError(404, "not_found", "That announcement was not found.");
  if (!announcement.requiresAck) throw new HttpError(400, "validation", "This notice does not ask for an acknowledgment.");
  const scope = await loadScope(ctx.repo);
  const student = assertStudent(scope, body.studentId);
  assertCanReadStudent(actor, student, scope);
  if (!canSeeAnnouncement(actor, announcement, scope)) throw new HttpError(403, "forbidden", "You cannot acknowledge this notice.");
  const existing = (await ctx.repo.listAcks()).find(
    (ack2) => ack2.announcementId === announcement.id && ack2.userId === actor.id && ack2.studentId === student.id
  );
  if (existing) return { id: existing.id, alreadyRecorded: true };
  const ack = {
    id: crypto.randomUUID(),
    announcementId: announcement.id,
    userId: actor.id,
    studentId: student.id,
    signedName: body.signedName,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.insertAck(ack);
  return {
    id: ack.id,
    message: "Acknowledgment stored in the diary. This is not a legally binding e-sign service, and no email was sent.",
    deliveryLabel: SIMULATED_DELIVERY
  };
}
async function notificationsList(ctx) {
  const actor = me(ctx);
  const items = (await ctx.repo.listNotifications()).filter((item) => item.userId === actor.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items, unread: items.filter((item) => !item.readAt).length, deliveryLabel: SIMULATED_DELIVERY };
}
async function notificationsRead(ctx) {
  const actor = me(ctx);
  const items = await ctx.repo.listNotifications();
  const item = items.find((row) => row.id === ctx.params.id);
  if (!item || item.userId !== actor.id) throw new HttpError(404, "not_found", "That notification was not found.");
  const next = { ...item, readAt: item.readAt ?? (/* @__PURE__ */ new Date()).toISOString() };
  await ctx.repo.updateNotification(next);
  return { id: next.id, readAt: next.readAt };
}
async function notificationsReadAll(ctx) {
  const actor = me(ctx);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const items = (await ctx.repo.listNotifications()).filter((item) => item.userId === actor.id && !item.readAt);
  for (const item of items) await ctx.repo.updateNotification({ ...item, readAt: now });
  return { updated: items.length };
}
async function adminUsers(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const scope = await loadScope(ctx.repo);
  const query = ctx.url.searchParams.get("q") ?? "";
  const role = ctx.url.searchParams.get("role") ?? "";
  const status = ctx.url.searchParams.get("status") ?? "";
  const items = scope.users.filter((user2) => !role || user2.role === role).filter((user2) => !status || user2.status === status).filter((user2) => !query || foldIncludes(`${user2.displayName} ${user2.email} ${user2.studentNumber ?? ""}`, query)).map((user2) => ({
    ...publicUser(user2),
    email: user2.email,
    className: classOf(scope, user2.classId)?.name ?? "",
    links: scope.links.filter((link) => link.parentId === user2.id || link.studentId === user2.id).map((link) => ({
      id: link.id,
      status: link.status,
      relationship: link.relationship,
      otherName: nameOf(scope, link.parentId === user2.id ? link.studentId : link.parentId)
    }))
  }));
  return { items };
}
async function adminCreateUser(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = userCreateSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  if (scope.users.some((user3) => user3.email.toLowerCase() === body.email.toLowerCase())) {
    throw new HttpError(400, "validation", "That email is already used by a demo account.");
  }
  if (body.role === "student") {
    if (!body.classId || !classOf(scope, body.classId)) throw new HttpError(400, "validation", "Choose a class for the student.");
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const user2 = {
    id: crypto.randomUUID(),
    email: body.email.toLowerCase(),
    displayName: body.displayName,
    role: body.role,
    status: body.status ?? "active",
    initials: initialsFrom(body.displayName),
    classId: body.role === "student" ? body.classId ?? null : null,
    studentNumber: null,
    listedInDemo: true,
    preferences: { timeStyle: "medium" },
    createdAt: now,
    updatedAt: now
  };
  await ctx.repo.insertUser(user2);
  await recordAudit(ctx.repo, actor.id, "user.create", "user", user2.id, { role: user2.role, status: user2.status });
  return { id: user2.id };
}
async function adminPatchUser(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = userPatchSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const user2 = scope.users.find((item) => item.id === ctx.params.id);
  if (!user2) throw new HttpError(404, "not_found", "That account was not found.");
  if (body.status === "deactivated" && user2.id === actor.id) {
    throw new HttpError(400, "validation", "You cannot deactivate the account you are using.");
  }
  if (body.classId && user2.role !== "student") throw new HttpError(400, "validation", "Only students have a class placement.");
  if (body.classId && !classOf(scope, body.classId)) throw new HttpError(400, "validation", "That class was not found.");
  const next = {
    ...user2,
    displayName: body.displayName ?? user2.displayName,
    initials: body.displayName ? initialsFrom(body.displayName) : user2.initials,
    status: body.status ?? user2.status,
    classId: body.classId === void 0 ? user2.classId : body.classId,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.updateUser(next);
  await recordAudit(ctx.repo, actor.id, "user.update", "user", user2.id, body);
  return { id: next.id, status: next.status };
}
async function adminAssign(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = assignmentSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const teacher = scope.users.find((user2) => user2.id === body.teacherId);
  if (!teacher || teacher.role !== "teacher") throw new HttpError(400, "validation", "Choose a teacher account.");
  if (!classOf(scope, body.classId)) throw new HttpError(400, "validation", "That class was not found.");
  if (scope.assignments.some((row2) => row2.teacherId === body.teacherId && row2.classId === body.classId)) {
    throw new HttpError(400, "validation", "That teacher is already assigned to this class.");
  }
  const row = { id: crypto.randomUUID(), teacherId: body.teacherId, classId: body.classId, isLead: Boolean(body.isLead) };
  await ctx.repo.insertAssignment(row);
  if (row.isLead) {
    const room = classOf(scope, body.classId);
    if (room) await ctx.repo.updateClass({ ...room, leadTeacherId: teacher.id });
  }
  await recordAudit(ctx.repo, actor.id, "teacher.assign", "teacher_assignment", row.id, row);
  return { id: row.id };
}
async function adminUnassign(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const scope = await loadScope(ctx.repo);
  const row = scope.assignments.find((item) => item.id === ctx.params.id);
  if (!row) throw new HttpError(404, "not_found", "That assignment was not found.");
  await ctx.repo.deleteAssignment(row.id);
  await recordAudit(ctx.repo, actor.id, "teacher.unassign", "teacher_assignment", row.id, row);
  return { ok: true };
}
async function adminCreateLink(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = linkCreateSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const parent = scope.users.find((user2) => user2.id === body.parentId);
  const student = scope.users.find((user2) => user2.id === body.studentId);
  if (!parent || parent.role !== "parent") throw new HttpError(400, "validation", "Choose a parent account.");
  if (!student || student.role !== "student") throw new HttpError(400, "validation", "Choose a student account.");
  if (scope.links.some((link2) => link2.parentId === parent.id && link2.studentId === student.id)) {
    throw new HttpError(400, "validation", "Those accounts are already linked.");
  }
  const link = {
    id: crypto.randomUUID(),
    parentId: parent.id,
    studentId: student.id,
    relationship: body.relationship,
    status: body.status ?? "needs_review",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.insertLink(link);
  await recordAudit(ctx.repo, actor.id, "guardian_link.create", "guardian_link", link.id, link);
  return { id: link.id };
}
async function adminPatchLink(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = linkPatchSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const link = scope.links.find((item) => item.id === ctx.params.id);
  if (!link) throw new HttpError(404, "not_found", "That link was not found.");
  const next = { ...link, status: body.status, relationship: body.relationship ?? link.relationship };
  await ctx.repo.updateLink(next);
  await recordAudit(ctx.repo, actor.id, "guardian_link.update", "guardian_link", link.id, body);
  return { id: next.id, status: next.status };
}
async function adminSettings(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = settingsPatchSchema.parse(await readJson(ctx.request));
  const current = await ctx.repo.getSettings();
  if (!current) throw new HttpError(500, "internal", "School settings are missing.");
  const next = {
    ...current,
    schoolName: body.schoolName ?? current.schoolName,
    academicYear: body.academicYear ?? current.academicYear,
    termLabel: body.termLabel ?? current.termLabel,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await ctx.repo.saveSettings(next);
  await recordAudit(ctx.repo, actor.id, "settings.update", "school_settings", next.id, body);
  return { settings: next };
}
async function adminPatchClass(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const body = classPatchSchema.parse(await readJson(ctx.request));
  const scope = await loadScope(ctx.repo);
  const room = classOf(scope, ctx.params.id);
  if (!room) throw new HttpError(404, "not_found", "That class was not found.");
  const next = {
    ...room,
    name: body.name ?? room.name,
    room: body.room ?? room.room,
    gradeLabel: body.gradeLabel ?? room.gradeLabel
  };
  await ctx.repo.updateClass(next);
  await recordAudit(ctx.repo, actor.id, "class.update", "class", room.id, body);
  return { id: next.id };
}
async function adminAudit(ctx) {
  const actor = me(ctx);
  requireAdmin(actor);
  const scope = await loadScope(ctx.repo);
  const query = ctx.url.searchParams.get("q") ?? "";
  const items = (await ctx.repo.listAudit()).map((event) => ({ ...event, actorName: nameOf(scope, event.actorId) })).filter((event) => !query || foldIncludes(`${event.action} ${event.actorName} ${event.detailJson}`, query)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items };
}
var routes = [
  { method: "GET", path: "/api/health", auth: false, handler: health },
  { method: "GET", path: "/api/demo/profiles", auth: false, handler: profiles },
  { method: "POST", path: "/api/demo/reset", auth: true, handler: resetDemo },
  { method: "GET", path: "/api/me", auth: true, handler: currentUser },
  { method: "PATCH", path: "/api/me/preferences", auth: true, handler: savePreferences },
  { method: "GET", path: "/api/dashboard", auth: true, handler: dashboard },
  { method: "GET", path: "/api/classes", auth: true, handler: classes },
  { method: "GET", path: "/api/homework", auth: true, handler: homeworkList },
  { method: "POST", path: "/api/homework", auth: true, handler: homeworkCreate },
  { method: "GET", path: "/api/homework/:id", auth: true, handler: homeworkDetail },
  { method: "PATCH", path: "/api/homework/:id", auth: true, handler: homeworkPatch },
  { method: "POST", path: "/api/homework/:id/complete", auth: true, handler: homeworkComplete },
  { method: "POST", path: "/api/homework/:id/flag", auth: true, handler: homeworkFlag },
  { method: "POST", path: "/api/homework/:id/comments", auth: true, handler: commentsCreate },
  { method: "GET", path: "/api/attendance", auth: true, handler: attendanceList },
  { method: "POST", path: "/api/attendance", auth: true, handler: attendanceSave },
  { method: "GET", path: "/api/progress", auth: true, handler: progressList },
  { method: "POST", path: "/api/progress", auth: true, handler: progressCreate },
  { method: "GET", path: "/api/progress/:id", auth: true, handler: progressDetail },
  { method: "PATCH", path: "/api/progress/:id", auth: true, handler: progressPatch },
  { method: "GET", path: "/api/meetings", auth: true, handler: meetingsList },
  { method: "POST", path: "/api/meetings", auth: true, handler: meetingsCreate },
  { method: "POST", path: "/api/meetings/:id/respond", auth: true, handler: meetingsRespond },
  { method: "GET", path: "/api/announcements", auth: true, handler: announcementsList },
  { method: "POST", path: "/api/announcements", auth: true, handler: announcementsCreate },
  { method: "POST", path: "/api/announcements/:id/acknowledge", auth: true, handler: announcementsAck },
  { method: "GET", path: "/api/notifications", auth: true, handler: notificationsList },
  { method: "POST", path: "/api/notifications/read-all", auth: true, handler: notificationsReadAll },
  { method: "POST", path: "/api/notifications/:id/read", auth: true, handler: notificationsRead },
  { method: "GET", path: "/api/admin/users", auth: true, handler: adminUsers },
  { method: "POST", path: "/api/admin/users", auth: true, handler: adminCreateUser },
  { method: "PATCH", path: "/api/admin/users/:id", auth: true, handler: adminPatchUser },
  { method: "POST", path: "/api/admin/assignments", auth: true, handler: adminAssign },
  { method: "DELETE", path: "/api/admin/assignments/:id", auth: true, handler: adminUnassign },
  { method: "POST", path: "/api/admin/guardian-links", auth: true, handler: adminCreateLink },
  { method: "PATCH", path: "/api/admin/guardian-links/:id", auth: true, handler: adminPatchLink },
  { method: "PATCH", path: "/api/admin/settings", auth: true, handler: adminSettings },
  { method: "PATCH", path: "/api/admin/classes/:id", auth: true, handler: adminPatchClass },
  { method: "GET", path: "/api/admin/audit", auth: true, handler: adminAudit }
];
function matchRoute(pathname, routePath) {
  const keys = [];
  const pattern = routePath.replace(/:([A-Za-z]+)/g, (_match, key) => {
    keys.push(key);
    return "([^/]+)";
  });
  const found = pathname.match(new RegExp(`^${pattern}$`));
  if (!found) return null;
  const params = {};
  keys.forEach((key, index) => {
    params[key] = decodeURIComponent(found[index + 1] ?? "");
  });
  return params;
}
async function requireActor(request, repo) {
  const id = request.headers.get("x-demo-user-id")?.trim();
  if (!id) throw new HttpError(401, "unauthorized", "Choose a demo profile. Passwords are not used in this demo.");
  const user2 = await repo.getUser(id);
  if (!user2) throw new HttpError(401, "unauthorized", "That demo profile does not exist.");
  if (user2.status !== "active") throw new HttpError(403, "forbidden", "This demo account is not active.");
  return user2;
}
async function handleRequest(request, repo) {
  if (request.method === "OPTIONS") {
    return json({ ok: true }, 204);
  }
  const url = new URL(request.url);
  try {
    const route = routes.find((item) => item.method === request.method && matchRoute(url.pathname, item.path));
    if (!route) throw new HttpError(404, "not_found", "That API route does not exist.");
    const params = matchRoute(url.pathname, route.path) ?? {};
    const actor = route.auth ? await requireActor(request, repo) : null;
    const data = await route.handler({ request, url, repo, actor, params });
    return json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

// worker/src/seed/ids.ts
var IDS = {
  claire: "user_claire",
  jenkins: "user_jenkins",
  noah: "user_noah",
  leo: "user_leo",
  maya: "user_maya",
  aarav: "user_aarav",
  chloe: "user_chloe",
  daniel: "user_daniel",
  emily: "user_emily",
  marcus: "user_marcus",
  priya: "user_priya",
  owen: "user_owen",
  samira: "user_samira",
  sarah: "user_sarah",
  mark: "user_mark",
  vikram: "user_vikram",
  linda: "user_linda",
  meera: "user_meera",
  helene: "user_helene",
  nina: "user_nina",
  joon: "user_joon",
  principal: "user_principal",
  admin: "user_admin",
  jordan: "user_jordan",
  class5b: "class_5b",
  class2a: "class_2a",
  class6b: "class_6b",
  hwGarden: "hw_garden",
  hwRivers: "hw_rivers",
  hwFractions: "hw_fractions",
  hwGrammar: "hw_grammar",
  hwMaya: "hw_maya_reading",
  hwOwen: "hw_owen_essay",
  noteLeo: "note_leo_science",
  noteMaya: "note_maya_reading",
  noteAarav: "note_aarav_math",
  noteOwen: "note_owen",
  meetLeo: "meet_leo",
  meetPriya: "meet_priya",
  meetMaya: "meet_maya",
  meetAarav: "meet_aarav",
  annMidterm: "ann_midterm",
  annSports: "ann_sports",
  annLibrary: "ann_library",
  ann2a: "ann_2a_reading"
};
function utcDay(base, offsetDays) {
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + offsetDays));
  return d.toISOString().slice(0, 10);
}
function utcStamp(base, offsetDays, hours = 15, minutes = 0) {
  return new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + offsetDays, hours, minutes, 0)
  ).toISOString();
}

// worker/src/seed/plan.ts
var prefs = (timeStyle = "medium") => ({ timeStyle });
function user(partial) {
  return {
    preferences: partial.preferences ?? prefs(),
    listedInDemo: partial.listedInDemo ?? false,
    updatedAt: partial.createdAt,
    ...partial
  };
}
function schedule(periods) {
  return periods;
}
function buildSeedPlan(now = /* @__PURE__ */ new Date()) {
  const created = utcStamp(now, -40, 9, 0);
  const today = utcDay(now, 0);
  const yesterday = utcDay(now, -1);
  const settings = {
    id: "school",
    schoolName: "Oakridge Academy",
    academicYear: "2025\u201326",
    termLabel: "Term 2",
    ready: true,
    updatedAt: utcStamp(now, -1, 8, 0)
  };
  const users = [
    user({
      id: IDS.claire,
      email: "claire.henderson@oakridge.example",
      displayName: "Mrs. Claire Henderson",
      role: "teacher",
      status: "active",
      initials: "CH",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.jenkins,
      email: "sarah.jenkins@oakridge.example",
      displayName: "Ms. Sarah Jenkins",
      role: "teacher",
      status: "active",
      initials: "SJ",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.noah,
      email: "noah.ellis@oakridge.example",
      displayName: "Mr. Noah Ellis",
      role: "teacher",
      status: "active",
      initials: "NE",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.principal,
      email: "arthur.sterling@oakridge.example",
      displayName: "Dr. Arthur Sterling",
      role: "principal",
      status: "active",
      initials: "AS",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.admin,
      email: "alex.vance@oakridge.example",
      displayName: "Alex Vance",
      role: "admin",
      status: "active",
      initials: "AV",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.jordan,
      email: "jordan.hale@oakridge.example",
      displayName: "Jordan Hale",
      role: "teacher",
      status: "pending",
      initials: "JH",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: utcStamp(now, -2, 11, 0)
    }),
    user({
      id: IDS.leo,
      email: "leo.miller@students.oakridge.example",
      displayName: "Leo Miller",
      role: "student",
      status: "active",
      initials: "LM",
      classId: IDS.class5b,
      studentNumber: "OK-8941",
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.maya,
      email: "maya.miller@students.oakridge.example",
      displayName: "Maya Miller",
      role: "student",
      status: "active",
      initials: "MM",
      classId: IDS.class2a,
      studentNumber: "OK-2204",
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.aarav,
      email: "aarav.patel@students.oakridge.example",
      displayName: "Aarav Patel",
      role: "student",
      status: "active",
      initials: "AP",
      classId: IDS.class5b,
      studentNumber: "OK-8821",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.chloe,
      email: "chloe.dubois@students.oakridge.example",
      displayName: "Chloe Dubois",
      role: "student",
      status: "active",
      initials: "CD",
      classId: IDS.class5b,
      studentNumber: "OK-8844",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.daniel,
      email: "daniel.kim@students.oakridge.example",
      displayName: "Daniel Kim",
      role: "student",
      status: "active",
      initials: "DK",
      classId: IDS.class5b,
      studentNumber: "OK-8910",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.emily,
      email: "emily.watson@students.oakridge.example",
      displayName: "Emily Watson",
      role: "student",
      status: "active",
      initials: "EW",
      classId: IDS.class5b,
      studentNumber: "OK-8803",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.marcus,
      email: "marcus.vance@students.oakridge.example",
      displayName: "Marcus Vance",
      role: "student",
      status: "active",
      initials: "MV",
      classId: IDS.class5b,
      studentNumber: "OK-8866",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.priya,
      email: "priya.sharma@students.oakridge.example",
      displayName: "Priya Sharma",
      role: "student",
      status: "active",
      initials: "PS",
      classId: IDS.class5b,
      studentNumber: "OK-8870",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.owen,
      email: "owen.brooks@students.oakridge.example",
      displayName: "Owen Brooks",
      role: "student",
      status: "active",
      initials: "OB",
      classId: IDS.class6b,
      studentNumber: "OK-6612",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.samira,
      email: "samira.khan@students.oakridge.example",
      displayName: "Samira Khan",
      role: "student",
      status: "active",
      initials: "SK",
      classId: IDS.class2a,
      studentNumber: "OK-2218",
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.sarah,
      email: "sarah.miller@family.example",
      displayName: "Sarah Miller",
      role: "parent",
      status: "active",
      initials: "SM",
      classId: null,
      studentNumber: null,
      listedInDemo: true,
      createdAt: created
    }),
    user({
      id: IDS.mark,
      email: "mark.miller@family.example",
      displayName: "Mark Miller",
      role: "parent",
      status: "active",
      initials: "MK",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.vikram,
      email: "vikram.patel@family.example",
      displayName: "Vikram Patel",
      role: "parent",
      status: "active",
      initials: "VP",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.linda,
      email: "linda.watson@family.example",
      displayName: "Dr. Linda Watson",
      role: "parent",
      status: "active",
      initials: "LW",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.meera,
      email: "meera.sharma@family.example",
      displayName: "Meera Sharma",
      role: "parent",
      status: "active",
      initials: "MS",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.helene,
      email: "helene.dubois@family.example",
      displayName: "Helene Dubois",
      role: "parent",
      status: "active",
      initials: "HD",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.nina,
      email: "nina.vance@family.example",
      displayName: "Nina Vance",
      role: "parent",
      status: "active",
      initials: "NV",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    }),
    user({
      id: IDS.joon,
      email: "joon.kim@family.example",
      displayName: "Joon Kim",
      role: "parent",
      status: "active",
      initials: "JK",
      classId: null,
      studentNumber: null,
      listedInDemo: false,
      createdAt: created
    })
  ];
  const classes2 = [
    {
      id: IDS.class5b,
      name: "Grade 5-B",
      gradeLabel: "Grade 5",
      room: "104",
      leadTeacherId: IDS.claire,
      createdAt: created,
      schedule: schedule([
        { label: "Period 1", subject: "English Literature", teacher: "Mrs. Claire Henderson", start: "09:00", end: "09:45", room: "104", kind: "class" },
        { label: "Period 2", subject: "Mathematics", teacher: "Mrs. Claire Henderson", start: "09:50", end: "10:35", room: "104", kind: "class" },
        { label: "Break", subject: "Morning break", teacher: "\u2014", start: "10:35", end: "10:50", room: "Courtyard", kind: "break" },
        { label: "Period 3", subject: "Social Studies", teacher: "Mrs. Claire Henderson", start: "10:50", end: "11:35", room: "104", kind: "class" },
        { label: "Period 4", subject: "Science", teacher: "Mrs. Claire Henderson", start: "11:40", end: "12:25", room: "Lab B", kind: "class" }
      ])
    },
    {
      id: IDS.class2a,
      name: "Grade 2-A",
      gradeLabel: "Grade 2",
      room: "210",
      leadTeacherId: IDS.noah,
      createdAt: created,
      schedule: schedule([
        { label: "Period 1", subject: "Reading", teacher: "Mr. Noah Ellis", start: "09:00", end: "09:40", room: "210", kind: "class" },
        { label: "Period 2", subject: "Numbers", teacher: "Mr. Noah Ellis", start: "09:45", end: "10:25", room: "210", kind: "class" },
        { label: "Break", subject: "Snack", teacher: "\u2014", start: "10:25", end: "10:45", room: "Hall", kind: "break" },
        { label: "Period 3", subject: "Story time", teacher: "Mr. Noah Ellis", start: "10:45", end: "11:25", room: "210", kind: "class" }
      ])
    },
    {
      id: IDS.class6b,
      name: "Grade 6-B",
      gradeLabel: "Grade 6",
      room: "118",
      leadTeacherId: IDS.jenkins,
      createdAt: created,
      schedule: schedule([
        { label: "Period 1", subject: "English", teacher: "Ms. Sarah Jenkins", start: "09:00", end: "09:45", room: "118", kind: "class" },
        { label: "Period 2", subject: "History", teacher: "Ms. Sarah Jenkins", start: "09:50", end: "10:35", room: "118", kind: "class" }
      ])
    }
  ];
  const assignments = [
    { id: "ta_claire_5b", teacherId: IDS.claire, classId: IDS.class5b, isLead: true },
    { id: "ta_noah_2a", teacherId: IDS.noah, classId: IDS.class2a, isLead: true },
    { id: "ta_jenkins_6b", teacherId: IDS.jenkins, classId: IDS.class6b, isLead: true }
  ];
  const links = [
    { id: "link_sarah_leo", parentId: IDS.sarah, studentId: IDS.leo, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_sarah_maya", parentId: IDS.sarah, studentId: IDS.maya, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_mark_leo", parentId: IDS.mark, studentId: IDS.leo, relationship: "Father", status: "needs_review", createdAt: utcStamp(now, -1, 10, 0) },
    { id: "link_vikram_aarav", parentId: IDS.vikram, studentId: IDS.aarav, relationship: "Father", status: "active", createdAt: created },
    { id: "link_linda_emily", parentId: IDS.linda, studentId: IDS.emily, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_meera_priya", parentId: IDS.meera, studentId: IDS.priya, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_helene_chloe", parentId: IDS.helene, studentId: IDS.chloe, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_nina_marcus", parentId: IDS.nina, studentId: IDS.marcus, relationship: "Mother", status: "active", createdAt: created },
    { id: "link_joon_daniel", parentId: IDS.joon, studentId: IDS.daniel, relationship: "Father", status: "active", createdAt: created }
  ];
  const hw = (row) => ({
    hasImage: false,
    imageName: null,
    imageMime: null,
    imageBytes: null,
    updatedAt: row.updatedAt ?? row.createdAt,
    ...row
  });
  const homework = [
    hw({
      id: IDS.hwGarden,
      classId: IDS.class5b,
      teacherId: IDS.claire,
      subject: "English Literature",
      title: "Chapter 4 Reading Comprehension & Character Sketch",
      instructions: "Read pages 42\u201349 of The Secret Garden. In your diary notebook, write a 150-word character sketch of Mary Lennox. A drawing in pencil is welcome. Submit a photo of your notes if you can.",
      dueAt: utcStamp(now, 2, 13, 30),
      lifecycle: "published",
      createdAt: utcStamp(now, -3, 8, 15)
    }),
    hw({
      id: IDS.hwRivers,
      classId: IDS.class5b,
      teacherId: IDS.claire,
      subject: "Social Studies",
      title: "State Capitals & Major River Systems Map",
      instructions: "Label the outline map with 10 state capitals and trace the Mississippi and Colorado rivers. Use colored pencil. Bring the map to afternoon social studies.",
      dueAt: utcStamp(now, 0, 16, 0),
      lifecycle: "published",
      createdAt: utcStamp(now, -6, 9, 0)
    }),
    hw({
      id: IDS.hwFractions,
      classId: IDS.class5b,
      teacherId: IDS.claire,
      subject: "Mathematics",
      title: "Fractions & Decimals Practice",
      instructions: "Complete exercises 1\u201315 on unlike fractions. Show each simplification step in your notebook. Circle the final answer.",
      dueAt: utcStamp(now, 1, 14, 0),
      lifecycle: "published",
      createdAt: utcStamp(now, -1, 15, 0)
    }),
    hw({
      id: IDS.hwGrammar,
      classId: IDS.class5b,
      teacherId: IDS.claire,
      subject: "English Literature",
      title: "Prepositions & Conjunctions Practice Worksheet",
      instructions: "Exercise sheet pages 12\u201314. Reviewed together in class. Kept here so families can look back.",
      dueAt: utcStamp(now, -5, 15, 0),
      lifecycle: "archived",
      createdAt: utcStamp(now, -12, 9, 0)
    }),
    hw({
      id: IDS.hwMaya,
      classId: IDS.class2a,
      teacherId: IDS.noah,
      subject: "Reading",
      title: "Read-aloud bookmark",
      instructions: "Read the picture book marked with Maya\u2019s bookmark. Tell someone at home one thing the character learned.",
      dueAt: utcStamp(now, 1, 15, 0),
      lifecycle: "published",
      createdAt: utcStamp(now, -2, 10, 0)
    }),
    hw({
      id: IDS.hwOwen,
      classId: IDS.class6b,
      teacherId: IDS.jenkins,
      subject: "English",
      title: "Short reflection on a community helper",
      instructions: "Write one paragraph about a community helper you admire. This assignment belongs to Grade 6-B only.",
      dueAt: utcStamp(now, 3, 15, 0),
      lifecycle: "published",
      createdAt: utcStamp(now, -1, 11, 0)
    })
  ];
  const classStudents = {
    [IDS.class5b]: [IDS.leo, IDS.aarav, IDS.chloe, IDS.daniel, IDS.emily, IDS.marcus, IDS.priya],
    [IDS.class2a]: [IDS.maya, IDS.samira],
    [IDS.class6b]: [IDS.owen]
  };
  const statuses = [];
  const completeExcept = /* @__PURE__ */ new Set([
    `${IDS.hwGarden}:${IDS.leo}`,
    `${IDS.hwGarden}:${IDS.marcus}`,
    `${IDS.hwFractions}:${IDS.leo}`,
    `${IDS.hwFractions}:${IDS.marcus}`,
    `${IDS.hwFractions}:${IDS.priya}`,
    `${IDS.hwFractions}:${IDS.chloe}`,
    `${IDS.hwMaya}:${IDS.maya}`,
    `${IDS.hwOwen}:${IDS.owen}`
  ]);
  for (const item of homework) {
    for (const studentId of classStudents[item.classId] ?? []) {
      const key = `${item.id}:${studentId}`;
      let state = completeExcept.has(key) ? "pending" : "complete";
      let flagReason = null;
      if (item.id === IDS.hwFractions && studentId === IDS.emily) {
        state = "flagged";
        flagReason = "Please show the working for unlike denominators before this is marked complete.";
      }
      statuses.push({
        id: `hs_${item.id}_${studentId}`,
        homeworkId: item.id,
        studentId,
        state,
        completedAt: state === "complete" ? utcStamp(now, -1, 7, 30) : null,
        flagReason,
        updatedAt: utcStamp(now, state === "pending" ? 0 : -1, 7, 40)
      });
    }
  }
  const comments = [
    {
      id: "c_leo_q",
      homeworkId: IDS.hwGarden,
      studentId: IDS.leo,
      authorId: IDS.leo,
      body: "Mrs. Henderson, should we draw the character sketch in pencil or ink?",
      createdAt: utcStamp(now, -1, 16, 14)
    },
    {
      id: "c_leo_a",
      homeworkId: IDS.hwGarden,
      studentId: IDS.leo,
      authorId: IDS.claire,
      body: "Pencil is great for the sketch, Leo. Use ink for the written paragraph.",
      createdAt: utcStamp(now, -1, 17, 22)
    },
    {
      id: "c_aarav_q",
      homeworkId: IDS.hwFractions,
      studentId: IDS.aarav,
      authorId: IDS.aarav,
      body: "Do we simplify before or after converting the mixed numbers?",
      createdAt: utcStamp(now, 0, 8, 5)
    }
  ];
  const mark = (studentId, classId, date, status, note, id) => ({
    id,
    classId,
    studentId,
    date,
    status,
    note,
    recordedBy: classId === IDS.class5b ? IDS.claire : classId === IDS.class2a ? IDS.noah : IDS.jenkins,
    createdAt: `${date}T08:20:00.000Z`,
    updatedAt: `${date}T08:20:00.000Z`
  });
  const attendance = [
    mark(IDS.leo, IDS.class5b, today, "present", "Checked in at the classroom door.", "att_leo_today"),
    mark(IDS.aarav, IDS.class5b, today, "present", null, "att_aarav_today"),
    mark(IDS.chloe, IDS.class5b, today, "absent", "Unexcused. In-app notice created for the linked guardian.", "att_chloe_today"),
    mark(IDS.daniel, IDS.class5b, today, "late", "Arrived after the bell. Bus delay note from the family.", "att_daniel_today"),
    mark(IDS.emily, IDS.class5b, today, "excused", "Doctor appointment note shared by Dr. Linda Watson.", "att_emily_today"),
    mark(IDS.priya, IDS.class5b, today, "present", null, "att_priya_today"),
    mark(IDS.maya, IDS.class2a, today, "present", null, "att_maya_today"),
    mark(IDS.samira, IDS.class2a, today, "late", "Arrived during reading.", "att_samira_today"),
    mark(IDS.owen, IDS.class6b, today, "present", null, "att_owen_today"),
    mark(IDS.leo, IDS.class5b, yesterday, "present", null, "att_leo_y1"),
    mark(IDS.chloe, IDS.class5b, yesterday, "present", null, "att_chloe_y1"),
    mark(IDS.marcus, IDS.class5b, yesterday, "absent", "Reported absent for the afternoon.", "att_marcus_y1"),
    mark(IDS.maya, IDS.class2a, yesterday, "present", null, "att_maya_y1")
  ];
  const notes = [
    {
      id: IDS.noteLeo,
      studentId: IDS.leo,
      teacherId: IDS.claire,
      classId: IDS.class5b,
      subject: "Science",
      body: "Leo showed wonderful leadership in the science group. He helped teammates organize measurements and encouraged them to share ideas. Keep the evening reading habit going.",
      createdAt: utcStamp(now, -1, 18, 0),
      updatedAt: utcStamp(now, -1, 18, 0)
    },
    {
      id: IDS.noteMaya,
      studentId: IDS.maya,
      teacherId: IDS.noah,
      classId: IDS.class2a,
      subject: "Reading",
      body: "Maya read two pages aloud with clear expression. She is ready for a slightly longer picture book this week.",
      createdAt: utcStamp(now, -2, 16, 0),
      updatedAt: utcStamp(now, -2, 16, 0)
    },
    {
      id: IDS.noteAarav,
      studentId: IDS.aarav,
      teacherId: IDS.claire,
      classId: IDS.class5b,
      subject: "Mathematics",
      body: "Aarav explains fraction steps clearly to a partner. This note is private to Aarav and his linked guardians.",
      createdAt: utcStamp(now, -3, 15, 10),
      updatedAt: utcStamp(now, -3, 15, 10)
    },
    {
      id: IDS.noteOwen,
      studentId: IDS.owen,
      teacherId: IDS.jenkins,
      classId: IDS.class6b,
      subject: "English",
      body: "Owen\u2019s last paragraph had a strong opening. This note belongs to Grade 6-B and is not visible to Grade 5 teachers.",
      createdAt: utcStamp(now, -2, 12, 0),
      updatedAt: utcStamp(now, -2, 12, 0)
    }
  ];
  const meetings = [
    {
      id: IDS.meetLeo,
      title: "Mid-term academic review",
      studentId: IDS.leo,
      parentId: IDS.sarah,
      teacherId: IDS.claire,
      scheduledBy: IDS.principal,
      startsAt: utcStamp(now, 3, 15, 15),
      endsAt: utcStamp(now, 3, 15, 30),
      location: "Room 104",
      agenda: "Look at Leo\u2019s reading milestone and how science group work is going.",
      response: "pending",
      createdAt: utcStamp(now, -1, 9, 0),
      updatedAt: utcStamp(now, -1, 9, 0)
    },
    {
      id: IDS.meetPriya,
      title: "Parent conference \u2014 Priya Sharma",
      studentId: IDS.priya,
      parentId: IDS.meera,
      teacherId: IDS.claire,
      scheduledBy: IDS.claire,
      startsAt: utcStamp(now, 1, 15, 45),
      endsAt: utcStamp(now, 1, 16, 0),
      location: "Room 104",
      agenda: "Celebrate Priya\u2019s map work and set a writing goal.",
      response: "accepted",
      createdAt: utcStamp(now, -4, 11, 0),
      updatedAt: utcStamp(now, -3, 12, 0)
    },
    {
      id: IDS.meetMaya,
      title: "Reading check-in",
      studentId: IDS.maya,
      parentId: IDS.sarah,
      teacherId: IDS.noah,
      scheduledBy: IDS.principal,
      startsAt: utcStamp(now, 5, 14, 0),
      endsAt: utcStamp(now, 5, 14, 15),
      location: "Room 210",
      agenda: "Share Maya\u2019s read-aloud progress and the next book.",
      response: "pending",
      createdAt: utcStamp(now, -1, 9, 30),
      updatedAt: utcStamp(now, -1, 9, 30)
    },
    {
      id: IDS.meetAarav,
      title: "Mathematics follow-up",
      studentId: IDS.aarav,
      parentId: IDS.vikram,
      teacherId: IDS.claire,
      scheduledBy: IDS.principal,
      startsAt: utcStamp(now, 4, 16, 0),
      endsAt: utcStamp(now, 4, 16, 15),
      location: "Room 104",
      agenda: "A short check on fraction homework. The family asked to reschedule.",
      response: "declined",
      createdAt: utcStamp(now, -6, 10, 0),
      updatedAt: utcStamp(now, -5, 18, 0)
    }
  ];
  const announcements = [
    {
      id: IDS.annMidterm,
      scope: "school",
      classId: null,
      authorId: IDS.principal,
      title: "Midterm assessment schedule",
      body: "Midterm examinations for Grades 5\u20138 begin later this term. Guardians are asked to acknowledge that they have read the timetable and the calculator rules. This acknowledgment is stored in the diary only. It is not a legally binding electronic signature service.",
      requiresAck: true,
      createdAt: utcStamp(now, -1, 16, 30),
      updatedAt: utcStamp(now, -1, 16, 30)
    },
    {
      id: IDS.annSports,
      scope: "school",
      classId: null,
      authorId: IDS.principal,
      title: "Annual sports day schedule",
      body: "Field event heats begin at 9:00 on the south oval. Families are welcome to attend. Bring a hat and a water bottle. No tickets are required.",
      requiresAck: false,
      createdAt: utcStamp(now, -4, 12, 0),
      updatedAt: utcStamp(now, -4, 12, 0)
    },
    {
      id: IDS.annLibrary,
      scope: "class",
      classId: IDS.class5b,
      authorId: IDS.claire,
      title: "Library book returns",
      body: "Grade 5-B: please return or renew borrowed books before the library desk closes tomorrow afternoon.",
      requiresAck: false,
      createdAt: utcStamp(now, -1, 13, 0),
      updatedAt: utcStamp(now, -1, 13, 0)
    },
    {
      id: IDS.ann2a,
      scope: "class",
      classId: IDS.class2a,
      authorId: IDS.noah,
      title: "Grade 2 reading folders",
      body: "Please send reading folders back on Monday so new books can go home.",
      requiresAck: false,
      createdAt: utcStamp(now, -2, 14, 0),
      updatedAt: utcStamp(now, -2, 14, 0)
    }
  ];
  const notifications = [
    {
      id: "n_claire_question",
      userId: IDS.claire,
      kind: "homework_question",
      title: "New homework question",
      body: "Leo Miller asked about the character sketch. In-app only. No email or SMS was sent.",
      href: `/homework/${IDS.hwGarden}?studentId=${IDS.leo}`,
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -1, 16, 14)
    },
    {
      id: "n_leo_reply",
      userId: IDS.leo,
      kind: "homework_reply",
      title: "Mrs. Henderson replied",
      body: "Pencil for the sketch, ink for the paragraph. In-app only. No email or SMS was sent.",
      href: `/homework/${IDS.hwGarden}`,
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -1, 17, 22)
    },
    {
      id: "n_sarah_meeting",
      userId: IDS.sarah,
      kind: "meeting",
      title: "Meeting invitation for Leo",
      body: "Dr. Arthur Sterling scheduled a mid-term review. Accept or decline in Meetings. In-app only. No email or SMS was sent.",
      href: "/meetings",
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -1, 9, 0)
    },
    {
      id: "n_sarah_sports",
      userId: IDS.sarah,
      kind: "announcement",
      title: "Annual sports day schedule",
      body: "A school announcement was published. In-app only. No email or SMS was sent.",
      href: "/announcements",
      readAt: utcStamp(now, -3, 18, 0),
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -4, 12, 0)
    },
    {
      id: "n_helene_absent",
      userId: IDS.helene,
      kind: "attendance",
      title: "Chloe was marked absent",
      body: "Grade 5-B attendance: absent. In-app only. No email or SMS was sent.",
      href: "/attendance",
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: `${today}T08:20:00.000Z`
    },
    {
      id: "n_joon_late",
      userId: IDS.joon,
      kind: "attendance",
      title: "Daniel was marked late",
      body: "Grade 5-B attendance: late. In-app only. No email or SMS was sent.",
      href: "/attendance",
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: `${today}T08:20:00.000Z`
    },
    {
      id: "n_admin_pending",
      userId: IDS.admin,
      kind: "admin",
      title: "Demo account waiting",
      body: "Jordan Hale is still pending activation.",
      href: "/admin",
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -2, 11, 5)
    },
    {
      id: "n_principal_ack",
      userId: IDS.principal,
      kind: "announcement",
      title: "Midterm notice is live",
      body: "Guardians can acknowledge the midterm timetable in the diary. No email was sent.",
      href: "/announcements",
      readAt: null,
      deliveryLabel: SIMULATED_DELIVERY,
      createdAt: utcStamp(now, -1, 16, 31)
    }
  ];
  const audit = [
    {
      id: "aud_jordan",
      actorId: IDS.admin,
      action: "user.create",
      entityType: "user",
      entityId: IDS.jordan,
      detailJson: JSON.stringify({ displayName: "Jordan Hale", role: "teacher", status: "pending" }),
      createdAt: utcStamp(now, -2, 11, 0)
    },
    {
      id: "aud_mark_link",
      actorId: IDS.admin,
      action: "guardian_link.create",
      entityType: "guardian_link",
      entityId: "link_mark_leo",
      detailJson: JSON.stringify({ parentId: IDS.mark, studentId: IDS.leo, status: "needs_review" }),
      createdAt: utcStamp(now, -1, 10, 0)
    },
    {
      id: "aud_attendance",
      actorId: IDS.claire,
      action: "attendance.save",
      entityType: "attendance",
      entityId: IDS.class5b,
      detailJson: JSON.stringify({ date: today, note: "Morning roll for Grade 5-B. Marcus Vance still unmarked." }),
      createdAt: `${today}T08:20:00.000Z`
    }
  ];
  return {
    settings,
    users,
    classes: classes2,
    assignments,
    links,
    homework,
    statuses,
    comments,
    attendance,
    notes,
    meetings,
    announcements,
    notifications,
    audit
  };
}

// worker/src/seed/apply.ts
async function applySeed(repo, now = /* @__PURE__ */ new Date()) {
  const plan = buildSeedPlan(now);
  for (const row of plan.users) await repo.insertUser(row);
  for (const row of plan.classes) await repo.insertClass(row);
  for (const row of plan.assignments) await repo.insertAssignment(row);
  for (const row of plan.links) await repo.insertLink(row);
  for (const row of plan.homework) await repo.insertHomework(row);
  for (const row of plan.statuses) await repo.upsertHomeworkStatus(row);
  for (const row of plan.comments) await repo.insertComment(row);
  for (const row of plan.attendance) await repo.upsertAttendance(row);
  for (const row of plan.notes) await repo.insertNote(row);
  for (const row of plan.meetings) await repo.insertMeeting(row);
  for (const row of plan.announcements) await repo.insertAnnouncement(row);
  for (const row of plan.notifications) await repo.insertNotification(row);
  for (const row of plan.audit) await repo.insertAudit(row);
  await repo.saveSettings(plan.settings);
}

// worker/src/db/memory.ts
function emptyState() {
  return {
    settings: null,
    users: [],
    classes: [],
    assignments: [],
    links: [],
    homework: [],
    statuses: [],
    comments: [],
    attendance: [],
    notes: [],
    meetings: [],
    announcements: [],
    acks: [],
    notifications: [],
    audit: [],
    attachments: /* @__PURE__ */ new Map()
  };
}
function createMemoryRepo() {
  const state = emptyState();
  const repo = {
    async getSettings() {
      return state.settings;
    },
    async saveSettings(settings) {
      state.settings = structuredClone(settings);
    },
    async listUsers() {
      return state.users.map((row) => structuredClone(row));
    },
    async getUser(id) {
      return structuredClone(state.users.find((row) => row.id === id) ?? null);
    },
    async insertUser(user2) {
      state.users.push(structuredClone(user2));
    },
    async updateUser(user2) {
      const index = state.users.findIndex((row) => row.id === user2.id);
      if (index >= 0) state.users[index] = structuredClone(user2);
    },
    async listClasses() {
      return state.classes.map((row) => structuredClone(row));
    },
    async getClass(id) {
      return structuredClone(state.classes.find((row) => row.id === id) ?? null);
    },
    async insertClass(room) {
      state.classes.push(structuredClone(room));
    },
    async updateClass(room) {
      const index = state.classes.findIndex((row) => row.id === room.id);
      if (index >= 0) state.classes[index] = structuredClone(room);
    },
    async listAssignments() {
      return state.assignments.map((row) => structuredClone(row));
    },
    async insertAssignment(row) {
      state.assignments.push(structuredClone(row));
    },
    async deleteAssignment(id) {
      state.assignments = state.assignments.filter((row) => row.id !== id);
    },
    async listLinks() {
      return state.links.map((row) => structuredClone(row));
    },
    async insertLink(row) {
      state.links.push(structuredClone(row));
    },
    async updateLink(row) {
      const index = state.links.findIndex((item) => item.id === row.id);
      if (index >= 0) state.links[index] = structuredClone(row);
    },
    async listHomework() {
      return state.homework.map((row) => structuredClone(row));
    },
    async getHomework(id) {
      return structuredClone(state.homework.find((row) => row.id === id) ?? null);
    },
    async insertHomework(row) {
      state.homework.push(structuredClone(row));
    },
    async updateHomework(row) {
      const index = state.homework.findIndex((item) => item.id === row.id);
      if (index >= 0) state.homework[index] = structuredClone(row);
    },
    async listHomeworkStatuses() {
      return state.statuses.map((row) => structuredClone(row));
    },
    async upsertHomeworkStatus(row) {
      const index = state.statuses.findIndex(
        (item) => item.homeworkId === row.homeworkId && item.studentId === row.studentId
      );
      if (index >= 0) state.statuses[index] = structuredClone(row);
      else state.statuses.push(structuredClone(row));
    },
    async listComments() {
      return state.comments.map((row) => structuredClone(row));
    },
    async insertComment(row) {
      state.comments.push(structuredClone(row));
    },
    async listAttendance() {
      return state.attendance.map((row) => structuredClone(row));
    },
    async upsertAttendance(row) {
      const index = state.attendance.findIndex(
        (item) => item.classId === row.classId && item.studentId === row.studentId && item.date === row.date
      );
      if (index >= 0) state.attendance[index] = structuredClone(row);
      else state.attendance.push(structuredClone(row));
    },
    async listNotes() {
      return state.notes.map((row) => structuredClone(row));
    },
    async getNote(id) {
      return structuredClone(state.notes.find((row) => row.id === id) ?? null);
    },
    async insertNote(row) {
      state.notes.push(structuredClone(row));
    },
    async updateNote(row) {
      const index = state.notes.findIndex((item) => item.id === row.id);
      if (index >= 0) state.notes[index] = structuredClone(row);
    },
    async listMeetings() {
      return state.meetings.map((row) => structuredClone(row));
    },
    async getMeeting(id) {
      return structuredClone(state.meetings.find((row) => row.id === id) ?? null);
    },
    async insertMeeting(row) {
      state.meetings.push(structuredClone(row));
    },
    async updateMeeting(row) {
      const index = state.meetings.findIndex((item) => item.id === row.id);
      if (index >= 0) state.meetings[index] = structuredClone(row);
    },
    async listAnnouncements() {
      return state.announcements.map((row) => structuredClone(row));
    },
    async getAnnouncement(id) {
      return structuredClone(state.announcements.find((row) => row.id === id) ?? null);
    },
    async insertAnnouncement(row) {
      state.announcements.push(structuredClone(row));
    },
    async listAcks() {
      return state.acks.map((row) => structuredClone(row));
    },
    async insertAck(row) {
      state.acks.push(structuredClone(row));
    },
    async listNotifications() {
      return state.notifications.map((row) => structuredClone(row));
    },
    async insertNotification(row) {
      state.notifications.push(structuredClone(row));
    },
    async updateNotification(row) {
      const index = state.notifications.findIndex((item) => item.id === row.id);
      if (index >= 0) state.notifications[index] = structuredClone(row);
    },
    async listAudit() {
      return state.audit.map((row) => structuredClone(row));
    },
    async insertAudit(row) {
      state.audit.push(structuredClone(row));
    },
    async saveAttachment(ownerId, dataUrl) {
      if (!dataUrl) state.attachments.delete(ownerId);
      else state.attachments.set(ownerId, dataUrl);
    },
    async readAttachment(ownerId) {
      return state.attachments.get(ownerId) ?? null;
    },
    async reset() {
      const fresh = emptyState();
      Object.assign(state, fresh);
      state.attachments = /* @__PURE__ */ new Map();
      await applySeed(repo);
    }
  };
  return repo;
}

// server/node-api.ts
var repoPromise = null;
function getDemoRepo() {
  if (!repoPromise) {
    repoPromise = (async () => {
      const repo = createMemoryRepo();
      const settings = await repo.getSettings();
      if (!settings?.ready) await repo.reset();
      return repo;
    })();
  }
  return repoPromise;
}
function headerValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  return value;
}
function requestBody(req) {
  if (req.method === "GET" || req.method === "HEAD" || req.body == null || req.body === "") return void 0;
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  return JSON.stringify(req.body);
}
function apiPath(req) {
  const raw = req.url || "/";
  const parsed = new URL(raw, "https://student-diary.local");
  if (parsed.pathname === "/api" || parsed.pathname.startsWith("/api/")) return parsed.pathname + parsed.search;
  const slug = req.query?.path;
  const parts = Array.isArray(slug) ? slug : typeof slug === "string" && slug ? [slug] : [];
  const pathname = parts.length ? `/api/${parts.map((part) => encodeURIComponent(part)).join("/")}` : parsed.pathname;
  return pathname + parsed.search;
}
async function toWebRequest(req) {
  const host = headerValue(req.headers.host) || "student-diary.vercel.app";
  const url = new URL(apiPath(req), `https://${host}`);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    const joined = headerValue(value);
    if (joined !== void 0) headers.set(key, joined);
  }
  const body = requestBody(req);
  return new Request(url, {
    method: req.method || "GET",
    headers,
    body
  });
}
async function handleNode(req, res) {
  const response = await handleRequest(await toWebRequest(req), await getDemoRepo());
  res.status(response.status);
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  res.send(Buffer.from(await response.arrayBuffer()));
}

// server/vercel-entry.ts
var config = {
  api: {
    bodyParser: {
      sizeLimit: "3mb"
    }
  }
};
function handler(req, res) {
  return handleNode(req, res);
}
export {
  config,
  handler as default
};
