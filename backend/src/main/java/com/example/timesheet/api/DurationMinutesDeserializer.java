package com.example.timesheet.api;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonMappingException;

import java.io.IOException;

public class DurationMinutesDeserializer extends JsonDeserializer<Integer> {
    @Override
    public Integer deserialize(JsonParser parser, DeserializationContext context) throws IOException {
        if (parser.hasToken(JsonToken.VALUE_NULL)) {
            return null;
        }
        if (parser.hasToken(JsonToken.VALUE_NUMBER_INT)) {
            try {
                return parser.getBigIntegerValue().intValueExact();
            } catch (ArithmeticException e) {
                throw JsonMappingException.from(parser, "Durasi harus bilangan bulat positif");
            }
        }
        throw JsonMappingException.from(parser, "Durasi harus bilangan bulat positif");
    }
}
