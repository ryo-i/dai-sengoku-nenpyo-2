import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CreatePersonDto } from '../persons/dto/create-person.dto';
import { PersonResponseDto } from '../persons/dto/person-response.dto';

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('大戦国・年表 API')
    .setDescription('人物の一覧と登録を返す API')
    .setVersion('1.0')
    .build();
}

export function createOpenApiDocument(app: INestApplication) {
  return SwaggerModule.createDocument(app, buildSwaggerConfig(), {
    extraModels: [PersonResponseDto, CreatePersonDto],
  });
}
